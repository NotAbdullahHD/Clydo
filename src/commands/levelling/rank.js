import { AttachmentBuilder } from 'discord.js';
import { render } from '../../lib/level-card.js';
import { profile, rewards } from '../../lib/levelling.js';
import { loadAvatar } from '../../lib/ship-card.js';

/**
 * `,rank` — level, xp, rank and the distance to the next level, drawn as a card.
 *
 * the numbers come from the configured system, so the `next role` line reads
 * whatever `,levelling setup` has stored for this server.
 */

export const name = 'rank';
export const names = ['lvl'];

export async function prefix(message, args) {
  if (!message.guild) return;

  const user = message.mentions.users.first()
    ?? (args[0] ? await message.client.users.fetch(String(args[0]).replace(/[<@!>]/g, '')).catch(() => null) : null)
    ?? message.author;

  const member = message.guild.members.cache.get(user.id)
    ?? await message.guild.members.fetch(user.id).catch(() => null);

  const state = profile(message.guild.id, user.id);
  const upcoming = rewards(message.guild.id).find((reward) => reward.level > state.level);
  const role = upcoming ? message.guild.roles.cache.get(upcoming.roleId) : null;

  const avatar = await loadAvatar(user.displayAvatarURL({ size: 256, extension: 'png' }));

  const png = await render({
    name: member?.displayName ?? user.username,
    avatar,
    level: state.level,
    xp: state.xp,
    rank: state.rank,
    into: state.into,
    span: state.span,
    percent: state.percent,
    role: role ? role.name : null,
  });

  await message.reply({
    content: `-# ${state.xp.toLocaleString('en-US')} xp  ·  rank ${state.rank}`,
    files: [new AttachmentBuilder(png, { name: `rank-${state.level}.png` })],
    allowedMentions: { parse: [] },
  });
}
