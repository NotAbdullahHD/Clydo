import { AttachmentBuilder } from 'discord.js';
import { render } from '../../lib/level-card.js';
import { profile, rewards } from '../../lib/levelling.js';
import { palette, panel } from '../../lib/theme.js';

/**
 * `,rank` — a card with three lines and one picture.
 *
 * the picture is the bar, nothing else: level, xp, rank and the next role are
 * text, because they change every message and a canvas full of text goes stale
 * the moment the font on the host does.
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

  const lines = [
    `**level ${state.level}**  ·  ${state.xp.toLocaleString('en-US')} xp  ·  rank #${state.rank}`,
    `${state.into.toLocaleString('en-US')} / ${state.span.toLocaleString('en-US')} xp to level ${state.level + 1}`,
  ];

  if (role) lines.push(`next role: **@${role.name}** at level ${upcoming.level}`);

  const embed = panel({
    description: lines.join('\n'),
    accent: palette.panel,
  })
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
