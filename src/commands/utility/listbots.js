import { say } from '../../lib/line.js';

/** `,listbots` — every bot in the server, capped so the message stays legal. */

export const name = 'listbots';

export async function prefix(message) {
  const bots = [...message.guild.members.cache.values()]
    .filter((member) => member.user.bot)
    .map((member) => member.user.username)
    .sort((a, b) => a.localeCompare(b));

  if (!bots.length) {
    await message.reply(say('no bots cached in this server yet.'));
    return;
  }

  const shown = bots.slice(0, 40);
  const rest = bots.length - shown.length;

  await message.reply(say(`${shown.join(', ')}${rest > 0 ? ` — and **${rest}** more` : ''}`));
}
