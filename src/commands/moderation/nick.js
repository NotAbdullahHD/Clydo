import { PermissionFlagsBits } from 'discord.js';
import { no, ok } from '../../lib/line.js';

/** `,nick @user <name>` — omit the name to reset. */

export const name = 'nick';
export const names = ['nickname'];

export async function prefix(message, args) {
  if (!message.member.permissions.has(PermissionFlagsBits.ManageNicknames)) {
    await message.reply(no('you need **manage nicknames** permission.'));
    return;
  }

  const target = message.mentions.members.first();
  if (!target) {
    await message.reply(no('usage: `,nick @user <name>` — leave the name out to reset.'));
    return;
  }

  if (!target.manageable) {
    await message.reply(no('i cannot rename them — check role hierarchy.'));
    return;
  }

  const wanted = args.slice(1).join(' ').trim() || null;
  const before = target.nickname || target.user.username;

  await target.setNickname(wanted);

  await message.reply(ok(message, `**${before}** is now **${wanted ?? target.user.username}**.`));
}
