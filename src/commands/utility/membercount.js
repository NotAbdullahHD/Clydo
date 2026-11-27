import { say } from '../../lib/line.js';

/** `,membercount` — one line, split by humans and bots. */

export const name = 'membercount';
export const names = ['members'];

export async function prefix(message) {
  const guild = message.guild;
  const bots = guild.members.cache.filter((member) => member.user.bot).size;
  const cached = guild.members.cache.size;
  const humans = cached - bots;

  await message.reply(say(`**${guild.memberCount}** members — **${humans}** humans, **${bots}** bots.`));
}
