import type { APIRoute } from 'astro';
import { validateSession } from '../../../../../lib/auth';
import { readFileFromRepo, writeFileToRepo } from '../../../../../plugins/_server';

export const prerender = false;

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET: APIRoute = async ({ request }) => {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = Object.fromEntries(
      cookieHeader.split(';').map((cookie) => {
        const [key, ...value] = cookie.trim().split('=');
        return [key, decodeURIComponent(value.join('='))];
      })
    );

    if (!await validateSession(cookies.admin_session)) {
      return json({ error: 'Não autorizado.' }, 401);
    }

    const raw = await readFileFromRepo('src/data/whatsappLeads.json');
    const clicksRaw = await readFileFromRepo('src/data/whatsappLeadClicks.json');
    let leads: any[] = [];
    let clicks: any[] = [];
    try {
      leads = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(leads)) leads = [];
    } catch {
      leads = [];
    }
    try {
      clicks = clicksRaw ? JSON.parse(clicksRaw) : [];
      if (!Array.isArray(clicks)) clicks = [];
    } catch {
      clicks = [];
    }

    leads.sort((a, b) => String(b.capturedAt || '').localeCompare(String(a.capturedAt || '')));
    clicks.sort((a, b) => String(b.clickedAt || '').localeCompare(String(a.clickedAt || '')));
    return json({ leads, clicks });
  } catch (err: any) {
    return json({ error: err.message || 'Erro ao carregar telefones.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ request }) => {
  try {
    const cookieHeader = request.headers.get('cookie') || '';
    const cookies = Object.fromEntries(
      cookieHeader.split(';').map((cookie) => {
        const [key, ...value] = cookie.trim().split('=');
        return [key, decodeURIComponent(value.join('='))];
      })
    );

    if (!await validateSession(cookies.admin_session)) {
      return json({ error: 'Não autorizado.' }, 401);
    }

    await Promise.all([
      writeFileToRepo('src/data/whatsappLeads.json', '[]\n', { message: 'CMS: Clear WhatsApp leads' }),
      writeFileToRepo('src/data/whatsappLeadClicks.json', '[]\n', { message: 'CMS: Clear WhatsApp clicks' }),
    ]);

    return json({ success: true });
  } catch (err: any) {
    return json({ error: err.message || 'Erro ao limpar registros.' }, 500);
  }
};
