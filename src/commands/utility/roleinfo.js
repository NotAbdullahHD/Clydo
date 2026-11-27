import { block, panel, section } from '../../lib/theme.js';
import { say } from '../../lib/line.js';
import { stamp } from '../../lib/time.js';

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

  await message.reply({
    embeds: [
      panel({
        title: 'roleinfo',
        description: section({
          heading: role.name,
          rows: [
            ['id', role.id],
            ['colour', colour(role)],
            ['members', String(role.members.size)],
            ['position', String(role.position)],
            ['hoisted', role.hoist ? 'yes' : 'no'],
            ['mentionable', role.mentionable ? 'yes' : 'no'],
            ['created', stamp(role.createdTimestamp)],
            ['permissions', String(role.permissions.toArray().length)],
          ],
        }),
      }),
    ],
  });
}
