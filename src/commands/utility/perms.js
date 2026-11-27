import { say } from '../../lib/line.js';
import { card } from '../../lib/view.js';

/** `,perms check [#channel]` — what the bot can and cannot do here. */

export const name = 'perms';

const wanted = {
  ViewChannel: 'view channel',
  SendMessages: 'send messages',
  EmbedLinks: 'embed links',
  AttachFiles: 'attach files',
  ReadMessageHistory: 'read history',
  ManageMessages: 'manage messages',
  AddReactions: 'add reactions',
};

export async function prefix(message, args) {
  if ((args[0] ?? '').toLowerCase() !== 'check') {
    await message.reply(say('usage: `,perms check [#channel]`'));
    return;
  }

  const channel = message.mentions.channels.first() ?? message.channel;
  const me = channel.guild.members.me ?? await channel.guild.members.fetchMe();
  const permissions = channel.permissionsFor(me);
  const missing = Object.keys(wanted).filter((flag) => !permissions?.has(flag));

  await message.reply(card({
    title: 'perms',
    note: `#${channel.name}`,
    groups: [
      {
        label: 'missing',
        rows: missing.length
          ? missing.map((flag) => [wanted[flag], 'no'])
          : [['nothing', 'every check passes.']],
      },
    ],
    footer: 'perms check',
  }));
}
