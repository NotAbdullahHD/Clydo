import { say } from '../../lib/line.js';
import { stamp } from '../../lib/time.js';

/** `,accountage [@user]` — when the account was made, and how long ago that was. */

export const name = 'accountage';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;

  await message.reply(say(
    `**${target.username}** — created ${stamp(target.createdTimestamp)} (${stamp(target.createdTimestamp, 'f')}).`,
  ));
}
