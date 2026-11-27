import { EmbedBuilder } from 'discord.js';

/**
 * slink visual system.
 *
 * doctrine: raw typography, strict lower-case, one muted lavender accent.
 * every response is built from the tokens below — never inline a colour,
 * a glyph or a separator in a command file.
 *
 * one shape for every reply:
 *   title        the command name, lower-case, rendered as a `##` heading
 *   description  `###` group headings with `label  ·  value` rows beneath them
 *   footer       a short closing line
 */

/**
 * discord dark grey is the default surface — embeds blend into the client
 * instead of shouting. lavender is the signature accent and stays rare; status
 * colours are only for status.
 */
export const palette = Object.freeze({
  panel: 0x2b2d31,
  recessed: 0x1e1f22,
  void: 0x000000,
  ink: 0xffffff,
  accent: 0x8d7bb4,
  good: 0x57f287,
  bad: 0xed4245,
  warn: 0xfee75c,
});

/** type marks — the only decorative characters slink is allowed to use. */
export const marks = Object.freeze({
  accent: '›',
  dot: '•',
  dash: '—',
  rule: '━━━━━━━━━━',
});

/**
 * control glyphs.
 *
 * arrows, a bin and a crown are not emoji, they are the furniture of a card —
 * but they are still glyphs, so they live here rather than in six commands.
 */
export const glyphs = Object.freeze({
  prev: '◀',
  next: '▶',
  trash: '🗑',
  crown: '👑',
  medals: ['🥇', '🥈', '🥉'],
});

/** strict lower-case. */
export const lower = (value) => String(value ?? '').toLowerCase();

/**
 * `label  ·  value` — one row.
 *
 * the bullet and the arrow are gone: a row is a label, a dot and the value, so a
 * card of ten rows reads as a table instead of a list of quotes. it is the shape
 * current bots use, and it survives being pasted anywhere.
 */
export function datapoint(label, value) {
  return `${lower(label)}  ·  ${value}`;
}

/** the same row, under any of its old names. */
export const row = datapoint;
export const entry = datapoint;

/** join lines without trailing whitespace noise. */
export const block = (...lines) => lines.flat().filter(Boolean).join('\n');

/** a group heading with its data lines beneath it. */
export function section({ heading, rows = [] }) {
  const lines = rows.filter(Boolean).map(([label, value]) => entry(label, value));
  if (heading) lines.unshift(`### ${lower(heading)}`);
  return lines.join('\n');
}

/** stack sections with one blank line between them. */
export const sections = (...groups) => groups.filter(Boolean).join('\n\n');

/**
 * human relative time. discord timestamps cannot render inside a rich block,
 * so dates are computed here.
 */
export function since(date, now = Date.now()) {
  const seconds = Math.max(0, Math.round((now - new Date(date).getTime()) / 1000));
  const units = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ];

  for (const [name, size] of units) {
    const value = Math.floor(seconds / size);
    if (value >= 1) return `${value} ${name}${value === 1 ? '' : 's'} ago`;
  }

  return 'just now';
}

/**
 * build a slink embed.
 *
 * the title is now a `##` heading inside the body rather than an embed title:
 * discord renders it as a real heading, which is the whole difference between a
 * card that looks current and one that looks like 2020. fields are folded into
 * the body for the same reason — a box inside a box was never the point.
 * titles, labels and footers are still lower-cased automatically.
 */
export function panel({ title, description, fields = [], footer, accent = null } = {}) {
  const embed = new EmbedBuilder().setColor(accent ?? palette.panel);

  const body = [
    title ? `## ${lower(title)}` : null,
    description,
    ...fields.map((field) => `**${lower(field.name)}**\n${field.value}`),
  ].filter(Boolean).join('\n\n');

  if (body) embed.setDescription(body);
  if (footer) embed.setFooter({ text: lower(footer) });

  return embed;
}
