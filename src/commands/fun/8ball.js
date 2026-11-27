import { say } from '../../lib/line.js';
import { eightball, pick } from '../../lib/replies.js';

/** `,8ball <question>` — one answer, one line. */

export const name = '8ball';
export const names = ['eightball'];

export async function prefix(message, args) {
  const question = args.join(' ').trim();

  if (!question) {
    await message.reply(say('ask something: `,8ball will i win`'));
    return;
  }

  await message.reply(say(pick(eightball, '8ball')));
}
