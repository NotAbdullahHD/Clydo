import { PermissionFlagsBits } from 'discord.js';
import { no, ok } from '../../lib/line.js';

/** `,timeout @user <10m|2h|1d> [reason]` — 5 seconds to 28 days. */

export const name = 'timeout';

const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

export async function prefix(message, args) {
  if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    await message.reply(no('you need **moderate members** permission.'));
    return;
  }

  const target = message.mentions.members.first();
  if (!target) {
    await message.reply(no('usage: `,timeout @user <10m|2h|1d> [reason]`'));
    return;
  }

  const duration = (args[1] ?? '').match(/^(\d+)(s|m|h|d)$/i);
  if (!duration) {
    await message.reply(no('duration looks like `10m`, `2h` or `1d`.'));
    return;
  }

  const ms = Number(duration[1]) * units[duration[2].toLowerCase()];

  if (ms < 5000) {
    await message.reply(no('the shortest timeout is 5 seconds.'));
    return;
  }

  if (ms > 28 * 86_400_000) {
    await message.reply(no('the longest timeout is 28 days.'));
    return;
  }

  if (!target.moderatable) {
    await message.reply(no('i cannot time them out — check my role position.'));
    return;
  }

  const reason = args.slice(2).join(' ') || 'no reason given';
  await target.timeout(ms, reason);

  await message.reply(ok(message, `**${target.user.username}** timed out for **${args[1]}** — ${reason}.`));
}
