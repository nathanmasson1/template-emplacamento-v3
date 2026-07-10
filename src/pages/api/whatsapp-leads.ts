import type { APIRoute } from 'astro';
import { readFileFromRepo, writeFileToRepo } from '../../plugins/_server';

export const prerender = false;

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const CLICK_RATE_LIMIT = 5;
const LEAD_RATE_LIMIT = 5;

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function checkRateLimit(key: string, limit: number) {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

function localDigits(value: any) {
  let digits = String(value || '').replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 11);
}

function formatPhone(value: any) {
  const digits = localDigits(value);
  if (digits.length === 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  return String(value || '').trim();
}

function isWhatsappContactUrl(value: any) {
  try {
    const url = new URL(String(value || ''));
    const hostname = url.hostname.replace(/^www\./, '').toLowerCase();
    const protocol = url.protocol.toLowerCase();

    if (protocol === 'whatsapp:') return Boolean(url.searchParams.get('phone'));
    if (hostname === 'wa.me') return url.pathname.replace(/\D/g, '').length >= 10;
    if (hostname === 'api.whatsapp.com' || hostname === 'web.whatsapp.com') return Boolean(url.searchParams.get('phone'));
  } catch {
    return false;
  }
  return false;
}

async function readJsonArray(filePath: string) {
  const raw = await readFileFromRepo(filePath);
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveClickEvent(body: any, request: Request, ip: string) {
  const targetUrl = String(body.targetUrl || '').trim();
  if (targetUrl && !isWhatsappContactUrl(targetUrl)) {
    return json({ error: 'Link de WhatsApp invÃ¡lido.' }, 400);
  }

  const phoneDigits = localDigits(body.phoneDigits || body.phone);
  const clicks = await readJsonArray('src/data/whatsappLeadClicks.json');
  const eventType = String(body.eventType || 'whatsapp_button_click').slice(0, 60);
  const clickedAt = new Date().toISOString();
  const click = {
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    eventType,
    clickedAt,
    phone: phoneDigits ? formatPhone(phoneDigits) : '',
    phoneDigits,
    pageUrl: String(body.pageUrl || '').slice(0, 500),
    pageTitle: String(body.pageTitle || '').slice(0, 200),
    sourceText: String(body.sourceText || '').slice(0, 120),
    targetUrl: targetUrl.slice(0, 800),
    userAgent: request.headers.get('user-agent') || '',
    ip,
  };

  if (eventType === 'modal_submit_click') {
    const submittedAt = Date.parse(clickedAt);
    const existingIndex = clicks.findIndex((item: any) => {
      const itemClickedAt = Date.parse(String(item.clickedAt || ''));
      return item.eventType === 'whatsapp_button_click'
        && item.targetUrl === click.targetUrl
        && item.pageUrl === click.pageUrl
        && item.ip === ip
        && Number.isFinite(itemClickedAt)
        && Number.isFinite(submittedAt)
        && submittedAt >= itemClickedAt
        && submittedAt - itemClickedAt <= 30 * 60 * 1000;
    });

    if (existingIndex >= 0) {
      clicks[existingIndex] = {
        ...clicks[existingIndex],
        phone: click.phone || clicks[existingIndex].phone || '',
        phoneDigits: click.phoneDigits || clicks[existingIndex].phoneDigits || '',
        submittedAt: clickedAt,
        lastEventType: eventType,
      };

      await writeFileToRepo(
        'src/data/whatsappLeadClicks.json',
        JSON.stringify(clicks, null, 2),
        { message: `WhatsApp click update: ${click.sourceText || click.eventType}` }
      );

      return json({ success: true, updated: true });
    }
  }

  clicks.unshift(click);

  await writeFileToRepo(
    'src/data/whatsappLeadClicks.json',
    JSON.stringify(clicks, null, 2),
    { message: `WhatsApp click: ${click.sourceText || click.eventType}` }
  );

  return json({ success: true });
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';

    const body = await request.json().catch(() => null);
    if (!body) return json({ error: 'Dados inválidos.' }, 400);

    if (body.eventType) {
      if (!checkRateLimit(`${ip}:click`, CLICK_RATE_LIMIT)) {
        return json({ success: true, limited: true });
      }
      return saveClickEvent(body, request, ip);
    }

    if (!checkRateLimit(`${ip}:lead`, LEAD_RATE_LIMIT)) {
      return json({ success: true, limited: true });
    }

    const phoneDigits = localDigits(body.phoneDigits || body.phone);
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      return json({ error: 'Digite um telefone válido com DDD.' }, 400);
    }

    const targetUrl = String(body.targetUrl || '').trim();
    if (targetUrl && !isWhatsappContactUrl(targetUrl)) {
      return json({ error: 'Link de WhatsApp inválido.' }, 400);
    }

    const leads = await readJsonArray('src/data/whatsappLeads.json');

    const lead = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      phone: formatPhone(phoneDigits),
      phoneDigits,
      capturedAt: new Date().toISOString(),
      pageUrl: String(body.pageUrl || '').slice(0, 500),
      pageTitle: String(body.pageTitle || '').slice(0, 200),
      sourceText: String(body.sourceText || '').slice(0, 120),
      targetUrl: targetUrl.slice(0, 800),
      userAgent: request.headers.get('user-agent') || '',
      ip,
    };

    leads.unshift(lead);

    await writeFileToRepo(
      'src/data/whatsappLeads.json',
      JSON.stringify(leads, null, 2),
      { message: `WhatsApp lead: ${lead.phone}` }
    );

    return json({ success: true });
  } catch (err: any) {
    return json({ error: err.message || 'Erro ao salvar telefone.' }, 500);
  }
};
