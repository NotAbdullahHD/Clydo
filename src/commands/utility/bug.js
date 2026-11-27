import { say } from '../../lib/line.js';
import { panel, section } from '../../lib/theme.js';

/**
 * `,bug <what happened>` — sends the report to the owner's dms.
 *
 * no ticket channel, no database: the report is only useful to one person, and a
 * dm is the shortest path to them.
 */

export const name = 'bug';

export async function prefix(message, args, client) {
  const text = args.join(' ').trim();

  if (!text) {
    await message.reply(say('what broke? `,bug the ,fm card shows the wrong artist`'));
    return;
  }

  const owner = process.env.OWNER_ID?.trim();
  const target = owner ? await client.users.fetch(owner).catch(() => null) : null;

  if (!target) {
    await message.reply(say('no owner is configured, so there is nowhere to send it.'));
    return;
  }

  const report = panel({
    title: 'bug report',
    description: section({
      heading: 'report',
      rows: [
        ['from', `${message.author.username} (${message.author.id})`],
        ['server', `${message.guild.name} (${message.guild.id})`],
        ['channel', `#${message.channel.name}`],
        ['text', text.slice(0, 1500)],
      ],
    }),
  });

  const sent = await target.send({ embeds: [report] }).catch(() => null);

  await message.reply(say(sent ? 'sent to the owner.' : 'the owner could not be messaged.'));
}
