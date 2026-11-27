import { AttachmentBuilder } from 'discord.js';
import { createCanvas } from '@napi-rs/canvas';
import { avatar, text } from '../../lib/meme.js';

/** `,slapimage [@user]` — two avatars, one hand, no ambiguity. */

export const name = 'slapimage';

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.client.user;
  const [mine, theirs] = await Promise.all([avatar(message.author, 320), avatar(target, 320)]);

  const canvas = createCanvas(900, 420);
  const context = canvas.getContext('2d');

  context.fillStyle = '#1e1f22';
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.drawImage(mine, 40, 50, 320, 320);
  context.drawImage(theirs, 540, 50, 320, 320);

  context.fillStyle = '#8d7bb4';
  context.font = 'bold 120px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('slap', canvas.width / 2, 210);

  text(canvas, message.author.username, { x: 200, y: 400, size: 26, colour: '#b9b9b9' });
  text(canvas, target.username, { x: 700, y: 400, size: 26, colour: '#b9b9b9' });

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'slap.png' })],
    allowedMentions: { parse: [] },
  });
}
