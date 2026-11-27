import { panel, row } from '../../lib/theme.js';
import { pick, truths } from '../../lib/replies.js';

/** `,truth` — one question worth answering badly. */

export const name = 'truth';

export async function prefix(message) {
  await message.reply({
    embeds: [panel({ title: 'truth', description: row('prompt', pick(truths, 'truth')) })],
    allowedMentions: { parse: [] },
  });
}
