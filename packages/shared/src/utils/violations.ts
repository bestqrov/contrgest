// Policy-violation patterns, shared by the WhatsApp logger and by the messages
// captured on the company phone, so every channel is checked the same way.
// French and Moroccan Arabic.
const VIOLATION_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /concurrenc[ei]/i, reason: 'Competitor mention' },
  { pattern: /prix\s+perso/i, reason: 'Unauthorized personal pricing' },
  { pattern: /paye[rz]\s+cash\s+direct/i, reason: 'Off-book cash transaction' },
  { pattern: /sans\s+facture/i, reason: 'Off-book sale (no invoice)' },
  { pattern: /whatsapp\s+perso/i, reason: 'Redirect to personal WhatsApp' },
  { pattern: /num(?:[ée]ro)?\s+perso/i, reason: 'Redirect to personal number' },
  { pattern: /telegram/i, reason: 'Redirect to Telegram' },
  { pattern: /signal\s+app|sur\s+signal/i, reason: 'Redirect to Signal' },
  { pattern: /منافس/i, reason: 'Competitor mention (Arabic)' },
  { pattern: /نقدي\s+مباشر/i, reason: 'Off-book cash (Arabic)' },
  { pattern: /بلا\s+فاتورة/i, reason: 'Off-book sale, no invoice (Arabic)' },
  { pattern: /رقم\s+شخصي|واتساب\s+شخصي/i, reason: 'Redirect to personal number (Arabic)' },
];

/** Returns the reason of the first matching violation, or null when the text is clean. */
export function matchViolation(content: string | null | undefined): string | null {
  if (!content) return null;
  for (const { pattern, reason } of VIOLATION_PATTERNS) {
    if (pattern.test(content)) return reason;
  }
  return null;
}
