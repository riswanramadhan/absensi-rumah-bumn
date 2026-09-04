/** Normalisasi nomor WhatsApp Indonesia untuk penyimpanan dan tautan chat. */
export function normalizeIndonesianWhatsApp(value: string | null | undefined): string {
  const digits = (value || '').replace(/\D/g, '');

  if (!digits) return '';
  if (digits.startsWith('62')) return `+${digits}`;
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `+62${digits}`;

  return `+${digits}`;
}

export function isValidIndonesianWhatsApp(value: string | null | undefined): boolean {
  return /^\+628\d{7,12}$/.test(normalizeIndonesianWhatsApp(value));
}

/** Nomor yang disyaratkan endpoint wa.me: hanya digit dalam format 62xxxxxxxxxx. */
export function toWhatsAppChatNumber(value: string | null | undefined): string {
  return normalizeIndonesianWhatsApp(value).replace(/^\+/, '');
}
