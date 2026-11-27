import { panel, section } from '../../lib/theme.js';
import { say } from '../../lib/line.js';

/** `,vcinfo [#channel]` — who is sitting in voice right now. */

export const name = 'vcinfo';

export async function prefix(message, args) {
  const mentioned = message.mentions.channels.first() ?? message.guild.channels.cache.get(args[0]);
  const channel = mentioned ?? message.member?.voice?.channel;

  if (!channel) {
    await message.reply(say('you are not in a voice channel — name one: `,vcinfo #general`.'));
    return;
  }

  const members = [...channel.members.values()];

  await message.reply({
    embeds: [
      panel({
        title: 'vcinfo',
        description: section({
          heading: channel.name,
          rows: [
            ['members', members.length ? members.map((member) => member.user.username).join(', ') : 'empty'],
            ['bitrate', `${Math.round((channel.bitrate ?? 0) / 1000)} kbps`],
            ['limit', channel.userLimit ? String(channel.userLimit) : 'unlimited'],
          ],
        }),
      }),
    ],
  });
}
