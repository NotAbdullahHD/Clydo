import { AttachmentBuilder } from 'discord.js';
import { avatar, frame, shade, text } from '../../lib/meme.js';

/** `,wasted [@user]` — grey, banded, and over. */

export const name = 'wasted';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;
  const canvas = await avatar(target);

  shade(canvas, 1);
  frame(canvas, '#000000', 8);
  text(canvas, 'wasted', { y: canvas.height * 0.78, size: 76, colour: '#c8102e' });

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'wasted.png' })],
    allowedMentions: { parse: [] },
  });
}
