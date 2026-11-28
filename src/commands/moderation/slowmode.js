import { PermissionFlagsBits } from 'discord.js';
import { no, ok } from '../../lib/line.js';

/** `,slowmode <0-21600>` — 0 turns it off. */

export const name = 'slowmode';

export async function prefix(message, args) {
  if (!message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
    await message.reply(no('you need **manage channels** permission.'));
    return;
  }

  const seconds = Number.parseInt(args[0], 10);
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > 21600) {
    await message.reply(no('usage: `,slowmode <0-21600>` — `0` turns it off, the top is 6 hours.'));
    return;
  }

  await message.channel.setRateLimitPerUser(seconds);

  await message.reply(ok(message, seconds === 0 ? 'slowmode off.' : `slowmode **${seconds}s** here.`));
}
