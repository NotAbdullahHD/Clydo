import { AttachmentBuilder } from 'discord.js';
import { avatar, frame, shade, text } from '../../lib/meme.js';

/** `,passed [@user]` — the green stamp on a poorly-lit photo. */

export const name = 'passed';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;
  const canvas = await avatar(target);

  shade(canvas, 0.8);
  frame(canvas, '#5ec269', 14);
  text(canvas, 'passed', {
    size: 96,
    colour: '#5ec269',
    stroke: '#0d1a10',
    rotate: -Math.PI / 12,
  });

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'passed.png' })],
    allowedMentions: { parse: [] },
  });
}
