import { say } from '../../lib/line.js';
import { cancel, create, pending } from '../../lib/reminders.js';
import { duration, moment, stamp } from '../../lib/time.js';

/**
 * `,reminder 10m water the plants`
 *
 * set by default; `list` and `clear` are the two subcommands that matter. the
 * ping arrives in the channel it was set in, because that is where the person is
 * likely to be.
 */

export const name = 'reminder';
export const names = ['remind', 'remindme'];

const DAY = 86_400_000;

export async function prefix(message, args) {
  const sub = (args[0] ?? '').toLowerCase();

  if (sub === 'list') {
    const rows = pending(message.author.id, 'reminder');

    await message.reply(say(rows.length
      ? rows.map((row, index) => `**${index + 1}.** ${row.text} — ${stamp(row.at)}`).join('\n')
      : 'nothing pending.'));

    return;
  }

  if (sub === 'clear') {
    const rows = pending(message.author.id, 'reminder');
    for (const row of rows) cancel(row.id, message.author.id);

    await message.reply(say(`cleared **${rows.length}** reminder${rows.length === 1 ? '' : 's'}.`));
    return;
  }

  const timing = sub === 'set' ? args[1] : args[0];
  const text = (sub === 'set' ? args.slice(2) : args.slice(1)).join(' ').trim();

  if (!timing) {
    await message.reply(say('usage: `,reminder 10m water the plants` — `list` and `clear` too.'));
    return;
  }

  const relative = duration(timing);
  const at = relative ? Date.now() + relative : moment(timing);
  const gap = at - Date.now();

  if (!at || gap < 1_000 || gap > 365 * DAY) {
    await message.reply(say('give me `10m`, `2h`, `1d` — or a date like `2026-01-01 18:30`.'));
    return;
  }

  create({
    userId: message.author.id,
    guildId: message.guildId,
    channelId: message.channel.id,
    kind: 'reminder',
    text: text || 'reminder',
    at,
  });

  await message.reply(say(`ok — ${stamp(at)}.`));
}
