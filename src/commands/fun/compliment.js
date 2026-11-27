import { say } from '../../lib/line.js';
import { compliments, pick } from '../../lib/replies.js';

/** `,compliment [@user]` — the other half of roast, same shape. */

export const name = 'compliment';
export const names = ['compliments'];

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;

  await message.reply(say(`**${target.username}** ${pick(compliments, 'compliment')}`));
}
