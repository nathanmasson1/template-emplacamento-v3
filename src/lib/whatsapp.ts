type ContactConfig = {
  phone?: string;
  whatsapp?: string;
  whatsappMessage?: string;
};

function onlyDigits(value: string) {
  return String(value || '').replace(/\D/g, '');
}

function extractWhatsappDigits(value: string) {
  const rawValue = String(value || '').trim();
  if (!rawValue) return '';

  try {
    const url = new URL(rawValue);
    const phoneParam = url.searchParams.get('phone');
    if (phoneParam) return onlyDigits(phoneParam);

    if (url.hostname.includes('wa.me')) {
      return onlyDigits(url.pathname);
    }
  } catch {
    // Plain numbers are handled below.
  }

  return onlyDigits(rawValue);
}

export function normalizeBrazilWhatsappNumber(value: string) {
  const digits = extractWhatsappDigits(value).replace(/^0+/, '');
  if (!digits) return '';
  return digits.startsWith('55') ? digits : `55${digits}`;
}

export function buildWhatsappHref(contact: ContactConfig = {}, fallbackMessage = '') {
  const number = normalizeBrazilWhatsappNumber(contact.whatsapp || contact.phone || '');
  if (!number) return '';

  const message = String(contact.whatsappMessage || fallbackMessage || '').trim();
  const url = new URL(`https://wa.me/${number}`);
  if (message) url.searchParams.set('text', message);
  return url.toString();
}

export function getWhatsappDisplay(contact: ContactConfig = {}, fallback = '') {
  return String(contact.whatsapp || contact.phone || fallback || '').trim();
}
