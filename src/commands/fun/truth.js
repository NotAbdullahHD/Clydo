import { say } from '../../lib/line.js';
import { pick, truths } from '../../lib/replies.js';

/** `,truth` — one question, nothing around it. */

export const name = 'truth';

export async function prefix(message) {
  await message.reply(say(pick(truths, 'truth')));
}
