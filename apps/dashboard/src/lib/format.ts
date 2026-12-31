export function formatMoney(amount: string | number, currency = 'MAD'): string {
  const value = Number(amount);
  const digits = Number.isInteger(value) ? 0 : 2;
  return `${value.toLocaleString('fr-MA', { minimumFractionDigits: digits, maximumFractionDigits: digits })} ${currency}`;
}

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('fr-MA');

/** Today as the browser sees it, in the format of a date input. */
export function todayInput(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}
