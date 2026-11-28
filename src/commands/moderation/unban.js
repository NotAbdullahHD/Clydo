import { PermissionFlagsBits } from 'discord.js';
import { no, ok } from '../../lib/line.js';

/** `,unban <userId> [reason]` — a banned user cannot be mentioned, so take the id. */

export const name = 'unban';

export async function prefix(message, args) {
  if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
    await message.reply(no('you need **ban members** permission.'));
    return;
  }

  const userId = args[0];
  if (!userId || !/^\d{17,20}$/.test(userId)) {
    await message.reply(no('usage: `,unban <userId> [reason]` — the id, since a banned account cannot be mentioned.'));
    return;
  }

  const reason = args.slice(1).join(' ') || 'no reason given';

  try {
    await message.guild.bans.remove(userId, reason);
  } catch (error) {
    await message.reply(no(`could not unban \`${userId}\` — not banned, or the id is wrong.`));
    return;
  }

  await message.reply(ok(message, `\`${userId}\` unbanned — ${reason}.`));
}
