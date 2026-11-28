import { AttachmentBuilder } from 'discord.js';
import { render } from '../../lib/level-card.js';
import { profile, rewards } from '../../lib/levelling.js';
import { palette, panel } from '../../lib/theme.js';

/**
 * `,rank` — slink's own take on the level card.
 *
 * the reference bot puts four lines of plain text beside a bar. this keeps the
 * bar but frames it the way every other slink card is framed: a `##` heading, a
 * quiet line of numbers under it, then the one thing a level card is for — how
 * far the next level is. the share of the server is ours; nobody else prints it.
 */

export const name = 'rank';
export const names = ['lvl'];

const percent = (value) => `${value.toLocaleString('en-US')}`;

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

  const lines = [
    `## level ${state.level}`,
    `-# ${percent(state.xp)} xp  ·  rank #${state.rank}  ·  top ${state.share}% of ${state.counted || 1}`,
    '',
    state.span > 0
      ? `${percent(state.into)} / ${percent(state.span)} xp to level ${state.level + 1}  ·  ${state.percent}%`
      : 'the top of the ladder.',
  ];

  if (role) lines.push(`next role  ·  **@${role.name}** at level ${upcoming.level}`);

  const embed = panel({ description: lines.join('\n'), accent: palette.panel })
    .setAuthor({
      name: (member?.displayName ?? user.username).toLowerCase(),
      iconURL: user.displayAvatarURL({ size: 128 }),
    })
    .setImage('attachment://bar.png');

  const png = await render({
    level: state.level,
    next: state.level + 1,
    percent: state.percent,
  });

  await message.reply({
    embeds: [embed],
    files: [new AttachmentBuilder(png, { name: 'bar.png' })],
    allowedMentions: { parse: [] },
  });
}
