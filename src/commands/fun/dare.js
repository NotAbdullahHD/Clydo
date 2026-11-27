import { panel, row } from '../../lib/theme.js';
import { dares, pick } from '../../lib/replies.js';

/** `,dare` — the other half of truth. */

export const name = 'dare';

export async function prefix(message) {
  await message.reply({
    embeds: [panel({ title: 'dare', description: row('dare', pick(dares, 'dare')) })],
    allowedMentions: { parse: [] },
  });
}
