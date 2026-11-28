import { confirm } from '../../lib/confirm.js';
import { get, save } from '../../lib/family.js';
import { no, say } from '../../lib/line.js';

/** `,disown @child` — remove a child from your family, after asking. */

export const name = 'disown';

export async function prefix(message) {
  const target = message.mentions.users.first();

  if (!target) {
    await message.reply(no('mention a child to disown.'));;
    return;
  }

  const authorData = await get(message.author.id);

  if (!authorData.children.includes(target.id)) {
    await message.reply(no('that user is not your child.'));;
    return;
  }

  await confirm(message, {
    title: 'disown',
    question: `remove **${target.username}** from your family?`,
    detail: 'they lose you as a parent, and your partner loses them too.',
    yes: 'disown',
    onConfirm: async (press) => {
      const mine = await get(message.author.id);
      mine.children = mine.children.filter((id) => id !== target.id);
      await save(mine);

      if (mine.partnerId) {
        const partnerData = await get(mine.partnerId);
        partnerData.children = partnerData.children.filter((id) => id !== target.id);
        await save(partnerData);
      }

      const childData = await get(target.id);
      childData.parent = null;
      await save(childData);

      await press.editReply({
        ...say(`**${target.username}** is no longer part of your family.`),
        allowedMentions: { parse: [] },
      });
    },
  });
}
