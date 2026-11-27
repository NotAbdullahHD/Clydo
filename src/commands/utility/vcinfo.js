import { say } from '../../lib/line.js';
import { card } from '../../lib/view.js';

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

  await message.reply(card({
    title: channel.name,
    note: `${members.length} in voice`,
    groups: [
      {
        label: 'occupants',
        rows: members.length
          ? members.map((member) => [member.user.username, member.user.bot ? 'bot' : 'human'])
          : [['empty', 'nobody is in here.']],
      },
      {
        label: 'channel',
        rows: [
          ['bitrate', `${Math.round((channel.bitrate ?? 0) / 1000)} kbps`],
          ['limit', channel.userLimit ? String(channel.userLimit) : 'unlimited'],
        ],
      },
    ],
  }));
}
