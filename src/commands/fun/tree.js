import { get } from '../../lib/family.js';
import { panel } from '../../lib/theme.js';

/** `,tree` — partner, parent and children for you or a mention. */

export const name = 'tree';

export async function prefix(message) {
  const user = message.mentions.users.first() ?? message.author;
  const data = await get(user.id);

  const partner = data.partnerId ? `<@${data.partnerId}>` : 'none';
  const parent = data.parent ? `<@${data.parent}>` : 'none';
  const children = data.children.length ? data.children.map((id) => `<@${id}>`).join(', ') : 'none';

  await message.reply({
    embeds: [panel({
      title: 'family tree',
      description: [
        `-# ${user.username}`,
        '',
        `partner  ·  ${partner}`,
        `parent  ·  ${parent}`,
        `children  ·  ${children}`,
      ].join('\n'),
    })],
    allowedMentions: { parse: [] },
  });
}
