/**
 * Utilitários de contacto directo (Telefone e WhatsApp) para Angola (+244).
 * Custo zero: usa protocolos nativos `tel:` e links oficiais `https://wa.me/`.
 */

export function normalizeAngolaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("244") && digits.length === 12) {
    return digits;
  }
  if (digits.length === 9 && digits.startsWith("9")) {
    return `244${digits}`;
  }
  throw new Error("Número angolano inválido (esperado formato 9XX XXX XXX ou +244 9XX XXX XXX).");
}

export function buildPhoneCallHref(rawPhone: string): string {
  const normalized = normalizeAngolaPhone(rawPhone);
  return `tel:+${normalized}`;
}

export function buildWhatsAppHref(params: {
  rawPhone: string;
  bookingCode: string;
  senderLabel: string;
  customText?: string;
}): string {
  const normalized = normalizeAngolaPhone(params.rawPhone);
  const message =
    params.customText ??
    `Olá! Contactando através do CargaAO sobre o pedido ${params.bookingCode} (${params.senderLabel}).`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function maskPhoneForDisplay(rawPhone: string): string {
  const normalized = normalizeAngolaPhone(rawPhone);
  return `+${normalized.slice(0, 3)} ${normalized.slice(3, 6)} ••• ${normalized.slice(9, 12)}`;
}
