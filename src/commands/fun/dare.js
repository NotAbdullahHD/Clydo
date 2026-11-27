import { say } from '../../lib/line.js';
import { dares, pick } from '../../lib/replies.js';

/** `,dare` — the other half of truth. */

export const name = 'dare';

export async function prefix(message) {
  await message.reply(say(pick(dares, 'dare')));
}
