import { say } from '../../lib/line.js';

/** `,listboosters` — who is actually paying for the emoji slots. */

export const name = 'listboosters';

export async function prefix(message) {
  const boosters = [...message.guild.members.cache.values()]
    .filter((member) => member.premiumSince)
    .map((member) => member.user.username)
    .sort((a, b) => a.localeCompare(b));

  if (!boosters.length) {
    await message.reply(say('nobody is boosting this server.'));
    return;
  }

  await message.reply(say(`${boosters.join(', ')} — **${boosters.length}** boosting.`));
}
