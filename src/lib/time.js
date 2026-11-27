/**
 * time, in the two directions the commands need it.
 *
 * `duration` reads what a person types — `10m`, `2h30m`, `1d` — and `human`
 * writes milliseconds back as words. both are shared so `,reminder`, `,timer`
 * and `,timediff` cannot disagree about what "1h" means.
 */

const units = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
  w: 604_800_000,
};

const words = [
  ['w', 604_800_000],
  ['d', 86_400_000],
  ['h', 3_600_000],
  ['m', 60_000],
  ['s', 1_000],
];

/** `10m`, `2h30m`, `1d 4h` → milliseconds, or null when it is not a duration. */
export function duration(input) {
  const text = String(input ?? '').trim().toLowerCase();
  if (!text) return null;

  const parts = text.match(/(\d+)\s*([smhdw])/g);
  if (!parts) return null;

  const left = text.replace(/(\d+)\s*([smhdw])/g, '').replace(/[\s,]/g, '');
  if (left) return null;

  const total = parts.reduce((sum, part) => {
    const [, amount, unit] = part.match(/(\d+)\s*([smhdw])/);
    return sum + Number(amount) * units[unit];
  }, 0);

  return total > 0 ? total : null;
}

/** a timestamp → `2h 15m`, or `0s`. */
export function human(ms) {
  let left = Math.max(0, Math.round(ms));
  const parts = [];

  for (const [unit, size] of words) {
    const amount = Math.floor(left / size);
    if (!amount) continue;

    parts.push(`${amount}${unit}`);
    left -= amount * size;

    if (parts.length === 2) break;
  }

  return parts.join(' ') || '0s';
}

/** a unix millisecond stamp in discord's own relative format. */
export const stamp = (ms, style = 'R') => `<t:${Math.floor(ms / 1000)}:${style}>`;

/**
 * a point in time, from `10m` (from now), `2026-01-01 18:30`, or a discord
 * timestamp someone pasted. returns milliseconds or null.
 */
export function moment(input, now = Date.now()) {
  const text = String(input ?? '').trim();

  const relative = text.match(/^in\s+(.+)$/i);
  if (relative) {
    const ms = duration(relative[1]);
    return ms ? now + ms : null;
  }

  if (/^\d{9,14}$/.test(text)) {
    const value = Number(text);
    return value < 1e12 ? value * 1000 : value;
  }

  const parsed = Date.parse(text.replace(' ', 'T'));
  return Number.isFinite(parsed) ? parsed : null;
}
