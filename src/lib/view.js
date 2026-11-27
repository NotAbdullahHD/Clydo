import { heading, payload, picture, quiet, rule, shell, text } from './card.js';
import { palette } from './theme.js';

/**
 * the modern card.
 *
 * a components-v2 container instead of an embed: one accent rail down the side,
 * a `##` heading, `###` group labels and quiet `-#` notes. that is the shape the
 * current generation of bots uses, and it reads lighter than an embed because
 * there is no title bar, no field boxes and no border around the content.
 *
 * groups are `[label, value]` pairs so a card can grow a row without touching
 * layout code.
 */

const group = (label, rows) => text([
  `### ${String(label).toLowerCase()}`,
  ...rows.filter(Boolean).map(([key, value]) => `${String(key).toLowerCase()}  ·  ${value}`),
].join('\n'));

export function card({
  title = null,
  note = null,
  groups = [],
  footer = null,
  avatar = null,
  image = null,
  accent = palette.panel,
} = {}) {
  const box = shell(accent);

  if (title) heading(box, { title, note, avatar });

  for (const { label, rows } of groups) {
    if (!rows?.length) continue;

    box.addSeparatorComponents(rule());
    box.addTextDisplayComponents(group(label, rows));
  }

  if (footer) box.addTextDisplayComponents(quiet(footer));
  if (image) picture(box, image);

  return payload(box);
}
