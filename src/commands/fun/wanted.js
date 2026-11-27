import { AttachmentBuilder } from 'discord.js';
import { createCanvas } from '@napi-rs/canvas';
import { avatar, sepia, text } from '../../lib/meme.js';

/** `,wanted [@user]` — a poster, a reward, a face that has seen things. */

export const name = 'wanted';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;
  const face = await avatar(target, 340);
  sepia(face);

  const canvas = createCanvas(512, 640);
  const context = canvas.getContext('2d');

  context.fillStyle = '#e8d7b0';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(face, 86, 150, 340, 340);

  context.strokeStyle = '#3a2b16';
  context.lineWidth = 6;
  context.strokeRect(86, 150, 340, 340);
  context.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  text(canvas, 'wanted', { y: 80, size: 74, colour: '#3a2b16', stroke: null });
  text(canvas, 'dead or alive', { y: 545, size: 40, colour: '#3a2b16', stroke: null });
  text(canvas, `reward: ${target.username}`, { y: 600, size: 26, colour: '#6b5636', stroke: null });

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'wanted.png' })],
    allowedMentions: { parse: [] },
  });
}
