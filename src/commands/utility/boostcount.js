import { say } from '../../lib/line.js';

/** `,boostcount` — boosts and the tier they bought. */

export const name = 'boostcount';
export const names = ['boosts'];

export async function prefix(message) {
  const guild = message.guild;

  await message.reply(say(`**${guild.premiumSubscriptionCount ?? 0}** boosts · tier **${guild.premiumTier}**`));
}
