import { AttachmentBuilder } from 'discord.js';
import { render } from '../../lib/level-card.js';
import { profile, rewards } from '../../lib/levelling.js';
import { palette, panel } from '../../lib/theme.js';

/**
 * `,rank` — three lines and the bar.
 *
 * the card used to carry a heading and a stats line and a percentage line and a
 * role line, which is more than anyone reads at a glance. now it is the numbers
 * that change, the distance to the next level, and the one picture.
 */

export const name = 'rank';
export const names = ['lvl'];

const count = (value) => value.toLocaleString('en-US');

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
    `**level ${state.level}**  ·  ${count(state.xp)} xp  ·  rank #${state.rank}`,
    `${count(state.into)} / ${count(state.span)} xp to level ${state.level + 1}`,
  ];

  if (role) lines.push(`next role  ·  **@${role.name}**`);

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
