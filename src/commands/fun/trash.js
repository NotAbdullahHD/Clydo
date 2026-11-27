import { AttachmentBuilder } from 'discord.js';
import { avatar, frame, shade, text } from '../../lib/meme.js';

/** `,trash [@user]` — straight in the bin. */

export const name = 'trash';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;
  const canvas = await avatar(target);

  shade(canvas, 0.9);
  frame(canvas, '#3f7f4a', 10);
  text(canvas, 'trash', { y: canvas.height * 0.86, size: 64, colour: '#8fd694' });

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'trash.png' })],
    allowedMentions: { parse: [] },
  });
}
