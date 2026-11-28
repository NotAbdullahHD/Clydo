import { open as pager } from '../../lib/pager.js';
import { leaderboard } from '../../lib/levelling.js';
import { glyphs } from '../../lib/theme.js';

/**
 * `,levelleaderboard` — the highest xp in the server, ten a page.
 *
 * levels are read off the current curve, so changing `,levelling config curve`
 * re-labels everyone without touching a stored row.
 */

export const name = 'levelleaderboard';
export const names = ['levellb', 'levels'];

const pageSize = 10;

export async function prefix(message) {
  if (!message.guild) return;

  const ranked = leaderboard(message.guild.id, 200);
  const pages = [];

  for (let offset = 0; offset < ranked.length; offset += pageSize) {
    pages.push(ranked.slice(offset, offset + pageSize).map((entry) => {
      const mark = glyphs.medals[entry.rank - 1] ?? `\`${entry.rank}.\``;
      return `${mark} <@${entry.userId}>  ·  level **${entry.level}**  ·  ${entry.xp.toLocaleString('en-US')} xp`;
    }));
  }

  await pager(message, {
    title: 'level leaderboard',
    note: 'everyone who has earned xp here',
    pages,
    empty: 'nobody has earned xp yet — say something.',
  });
}
