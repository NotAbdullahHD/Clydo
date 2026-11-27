import { panel, row } from '../../lib/theme.js';
import { pick, roasts } from '../../lib/replies.js';

/** `,roast [@user]` — a line from the list, aimed at the mention or the caller. */

export const name = 'roast';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;

  await message.reply({
    embeds: [panel({ title: 'roast', description: row(target.username, pick(roasts, 'roast')) })],
    allowedMentions: { parse: [] },
  });
}
