export type PlateRead = { plate: string; ocrConfidence: number };
export type Verdict = 'waiting' | 'allowed' | 'unknown';

const MIN_CONFIDENCE = 0.9;

export function normalizePlate(plate: string): string {
  return plate.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
}

export function judge(plates: PlateRead[], allowed: ReadonlySet<string>): Verdict {
  const readable = plates.filter((p) => p.ocrConfidence >= MIN_CONFIDENCE);
  if (readable.length === 0) return 'waiting';
  return readable.some((p) => allowed.has(normalizePlate(p.plate))) ? 'allowed' : 'unknown';
}

export function withCooldown(action: () => void, cooldownMs: number, now: () => number = Date.now) {
  let readyAt = 0;
  return () => {
    if (now() < readyAt) return;
    readyAt = now() + cooldownMs;
    action();
  };
}
