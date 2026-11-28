import { PermissionFlagsBits } from 'discord.js';
import { no, ok } from '../../lib/line.js';
import { panel, palette } from '../../lib/theme.js';

/** `,warn @user [reason]` — dms the warning, then says so in one line. */

export const name = 'warn';

export async function prefix(message, args) {
  if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    await message.reply(no('you need **moderate members** permission.'));
    return;
  }

  const target = message.mentions.members.first();
  if (!target) {
    await message.reply(no('usage: `,warn @user [reason]`'));
    return;
  }

  const reason = args.slice(1).join(' ') || 'no reason given';

  await target.user.send({
    embeds: [panel({
      title: 'warning',
      description: [
        `**${message.guild.name}**`,
        `from  ·  ${message.author.username}`,
        `reason  ·  ${reason}`,
      ].join('\n'),
      accent: palette.warn,
    })],
  }).catch(() => {});

  await message.reply(ok(message, `**${target.user.username}** warned — ${reason}.`));
}
