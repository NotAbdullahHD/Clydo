import { say } from '../../lib/line.js';
import { stamp } from '../../lib/time.js';
import { card } from '../../lib/view.js';

/** `,roleinfo <@role|name|id>` — what a role is and who has it. */

export const name = 'roleinfo';

const colour = (role) => `#${role.colors.primaryColor.toString(16).padStart(6, '0')}`;

export async function prefix(message, args) {
  const wanted = args.join(' ').trim();
  const role = message.mentions.roles.first()
    ?? message.guild.roles.cache.get(wanted)
    ?? message.guild.roles.cache.find((candidate) => candidate.name.toLowerCase() === wanted.toLowerCase());

  if (!role) {
    await message.reply(say('usage: `,roleinfo @role` — or the role name.'));
    return;
  }

  await message.reply(card({
    title: role.name,
    note: `${role.members.size} member${role.members.size === 1 ? '' : 's'} · position ${role.position}`,
    groups: [
      {
        label: 'role',
        rows: [
          ['id', role.id],
          ['colour', colour(role)],
          ['created', stamp(role.createdTimestamp)],
        ],
      },
      {
        label: 'flags',
        rows: [
          ['hoisted', role.hoist ? 'yes' : 'no'],
          ['mentionable', role.mentionable ? 'yes' : 'no'],
          ['permissions', String(role.permissions.toArray().length)],
        ],
      },
    ],
    footer: 'roleinfo',
  }));
}
