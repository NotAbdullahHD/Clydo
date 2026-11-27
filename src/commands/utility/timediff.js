import { say } from '../../lib/line.js';
import { human, moment } from '../../lib/time.js';

/**
 * `,timediff 2026-01-01` or `,timediff 2026-01-01 | 2026-03-04`
 *
 * one date is measured against now; two are measured against each other. the
 * answer is the gap, written the way the timer commands write time.
 */

export const name = 'timediff';
export const names = ['timeleft', 'until'];

export async function prefix(message, args) {
  const raw = args.join(' ').trim();

  if (!raw) {
    await message.reply(say('usage: `,timediff 2026-01-01` or `,timediff 2026-01-01 | 2026-03-04`'));
    return;
  }

  const [first, second] = raw.split('|').map((part) => part.trim());
  const start = moment(first);
  const end = second ? moment(second) : Date.now();

  if (!start || !end) {
    await message.reply(say('i could not read that date. try `2026-01-01 18:30`.'));
    return;
  }

  const gap = end - start;

  await message.reply(say(`${gap >= 0 ? '' : 'minus '}**${human(Math.abs(gap))}**`));
}
