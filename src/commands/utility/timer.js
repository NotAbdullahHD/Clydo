import { say } from '../../lib/line.js';
import { cancel, create, pending } from '../../lib/reminders.js';
import { duration, human, stamp } from '../../lib/time.js';

/**
 * `,timer 5m pasta`
 *
 * the same table as reminders with a different word and a different sentence
 * when it fires — a timer is a reminder you set for right now.
 */

export const name = 'timer';
export const names = ['timers'];

const HOUR = 3_600_000;

export async function prefix(message, args) {
  const sub = (args[0] ?? '').toLowerCase();

  if (sub === 'list') {
    const rows = pending(message.author.id, 'timer');

    await message.reply(say(rows.length
      ? rows.map((row) => `${row.text} — ${stamp(row.at)}`).join('\n')
      : 'no timers running.'));

    return;
  }

  if (sub === 'stop') {
    const rows = pending(message.author.id, 'timer').sort((a, b) => b.id - a.id);

    if (!rows.length) {
      await message.reply(say('no timers running.'));
      return;
    }

    cancel(rows[0].id, message.author.id);
    await message.reply(say(`stopped \`${rows[0].text}\`.`));
    return;
  }

  const timing = sub === 'set' ? args[1] : args[0];
  const text = (sub === 'set' ? args.slice(2) : args.slice(1)).join(' ').trim();
  const ms = duration(timing);

  if (!ms || ms > 24 * HOUR) {
    await message.reply(say('usage: `,timer 5m pasta` — anything up to a day.'));
    return;
  }

  create({
    userId: message.author.id,
    guildId: message.guildId,
    channelId: message.channel.id,
    kind: 'timer',
    text: text || 'timer',
    at: Date.now() + ms,
  });

  await message.reply(say(`timer set for **${human(ms)}** — ${text || 'timer'}.`));
}
