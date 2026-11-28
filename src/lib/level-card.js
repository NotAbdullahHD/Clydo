import { createCanvas } from '@napi-rs/canvas';
import { font } from './fonts.js';

/**
 * the progress strip.
 *
 * the only picture `,rank` sends: the level either side, the bar between them and
 * the percentage above the fill. everything else — the name, the xp, the next
 * role — is text in the card, so the image is decoration and not a whole panel.
 *
 * the bar climbs through a set of gradients as the level does, so a level 40 bar
 * does not look like a level 2 one.
 */

const WIDTH = 900;
const HEIGHT = 250;

const ink = {
  mint: ['#c9fff1', '#7fe0cd'],
  label: '#f2f3f5',
  track: 'rgba(255,255,255,0.18)',
};

/**
 * one gradient per rung of levels, lowest first.
 *
 * blending between rungs read as mud in the middle of the ladder (olive, then
 * mauve), so each rung has its own pair and the bar changes at the boundary
 * instead of drifting through colours nobody picked.
 */
const rungs = [
  { from: 0, a: '#7c5cff', b: '#ff5cc8' },
  { from: 10, a: '#3fa9ff', b: '#a45cff' },
  { from: 25, a: '#2bd6a8', b: '#3fa9ff' },
  { from: 50, a: '#ffb43f', b: '#ff5c7a' },
  { from: 100, a: '#ffee76', b: '#ff783c' },
];

/** the two ends of the bar for a level. */
export function gradientFor(level) {
  const at = Math.max(0, level);
  const rung = [...rungs].reverse().find((entry) => at >= entry.from) ?? rungs[0];

  return { from: rung.a, to: rung.b };
}

function rounded(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/** three digits in a 250px strip need to be smaller than one. */
const numeralSize = (value) => (String(value).length >= 3 ? 84 : String(value).length === 2 ? 106 : 136);

/** a level number, filled with the mint gradient the whole card is built around. */
function numeral(ctx, value, x, align) {
  const height = ctx.canvas.height;
  const paint = ctx.createLinearGradient(0, height * 0.28, 0, height * 0.86);
  paint.addColorStop(0, ink.mint[0]);
  paint.addColorStop(1, ink.mint[1]);

  const size = numeralSize(value);
  ctx.font = font(size, true);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = paint;
  ctx.fillText(String(value), x, height * 0.52);

  return ctx.measureText(String(value)).width;
}

/**
 * render the strip.
 * @param {{ level: number, next?: number, percent: number }} strip
 * @returns {Promise<Buffer>} png bytes
 */
export async function render({ level, next = level + 1, percent }) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  const pad = 36;
  const gap = 30;
  const barHeight = 40;
  const barY = HEIGHT * 0.5 - barHeight / 2;
  const clamped = Math.max(0, Math.min(100, percent));

  // draw the numbers first: two- and three-digit levels are wider, and the bar
  // has to start after them instead of under them.
  const leftWidth = numeral(ctx, level, pad, 'left');
  const rightWidth = numeral(ctx, next, WIDTH - pad, 'right');

  const left = pad + leftWidth + gap;
  const right = WIDTH - pad - rightWidth - gap;

  // the empty rail the fill sits in
  rounded(ctx, left, barY, right - left, barHeight, barHeight / 2);
  ctx.fillStyle = ink.track;
  ctx.fill();

  if (clamped > 0) {
    const width = ((right - left) * clamped) / 100;
    const paint = ctx.createLinearGradient(left, 0, left + width, 0);
    const gradient = gradientFor(level);
    paint.addColorStop(0, gradient.from);
    paint.addColorStop(1, gradient.to);

    ctx.save();
    rounded(ctx, left, barY, Math.max(barHeight, width), barHeight, barHeight / 2);
    ctx.clip();
    ctx.fillStyle = paint;
    ctx.fillRect(left, barY, width, barHeight);
    ctx.restore();

    // the label rides above the fill, but never off the end of the strip
    const label = `${clamped}%`;
    ctx.font = font(32, true);
    const labelWidth = ctx.measureText(label).width;
    const labelX = Math.min(Math.max(left + width, left + labelWidth / 2), right - labelWidth / 2);

    ctx.fillStyle = ink.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, labelX, barY - 14);
  }

  return canvas.encode('png');
}
