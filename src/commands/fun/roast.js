import { say } from '../../lib/line.js';
import { pick, roasts } from '../../lib/replies.js';

/** `,roast [@user]` — one line, aimed at the mention or the caller. */

export const name = 'roast';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;

  await message.reply(say(`**${target.username}** ${pick(roasts, 'roast')}`));
}
