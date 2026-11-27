import { AttachmentBuilder } from 'discord.js';
import { createCanvas } from '@napi-rs/canvas';
import { SIZE, avatar } from '../../lib/meme.js';

/** `,enlarge [@user]` — zoomed in and blown up, blocky on purpose. */

export const name = 'enlarge';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;
  const source = await avatar(target);
  const canvas = createCanvas(SIZE, SIZE);
  const context = canvas.getContext('2d');

  /* crop the middle at half width, then paint it back at full size: a 2× zoom. */
  const crop = SIZE / 2;
  context.imageSmoothingEnabled = false;
  context.drawImage(source, SIZE / 4, SIZE / 4, crop, crop, 0, 0, SIZE, SIZE);

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'enlarge.png' })],
    allowedMentions: { parse: [] },
  });
}
