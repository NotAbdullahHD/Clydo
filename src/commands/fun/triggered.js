import { AttachmentBuilder } from 'discord.js';
import { avatar, text, tint } from '../../lib/meme.js';

/** `,triggered [@user]` — the red wash every internet argument deserves. */

export const name = 'triggered';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;
  const canvas = await avatar(target);

  tint(canvas, [255, 40, 40], 0.6);
  text(canvas, 'triggered', { y: canvas.height * 0.84, size: 58 });

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'triggered.png' })],
    allowedMentions: { parse: [] },
  });
}
