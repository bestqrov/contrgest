export const FRESHNESS = {
  live: { color: '#22c55e', label: 'Moins de 15 min' },
  recent: { color: '#f59e0b', label: 'Moins de 2 h' },
  old: { color: '#94a3b8', label: 'Plus ancien' },
} as const;

export function freshness(timestamp: string): keyof typeof FRESHNESS {
  const minutes = (Date.now() - new Date(timestamp).getTime()) / 60_000;
  if (minutes < 15) return 'live';
  if (minutes < 120) return 'recent';
  return 'old';
}
