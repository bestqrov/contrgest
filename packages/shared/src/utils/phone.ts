/**
 * One spelling per number, so "06 12 34 56 78", "00212612345678" and "+212612345678"
 * are the same account. Local numbers are taken as Moroccan.
 */
export function normalizePhone(input: string): string {
  const digits = input.trim().replace(/[\s.\-()]/g, '');
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  if (/^0[5-8]\d{8}$/.test(digits)) return `+212${digits.slice(1)}`;
  if (/^212\d{9}$/.test(digits)) return `+${digits}`;
  return digits;
}

export function phoneToWhatsappJid(phone: string): string {
  return `${phone.replace(/\D/g, '')}@s.whatsapp.net`;
}
