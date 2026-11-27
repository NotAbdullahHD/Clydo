import { AttachmentBuilder } from 'discord.js';
import { avatar, shade, text } from '../../lib/meme.js';

/** `,jailcard [@user]` — behind bars. */

export const name = 'jailcard';
export const names = ['jailpic'];

export async function prefix(message) {
  const target = message.mentions.users.first() ?? message.author;
  const canvas = await avatar(target);
  const context = canvas.getContext('2d');

  shade(canvas, 0.65);

  /* five bars, plus the two that run across. */
  context.fillStyle = 'rgba(18, 18, 18, 0.92)';

  for (let index = 1; index <= 5; index += 1) {
    context.fillRect((canvas.width / 6) * index - 9, 0, 18, canvas.height);
  }

  context.fillRect(0, canvas.height * 0.08, canvas.width, 16);
  context.fillRect(0, canvas.height * 0.86, canvas.width, 16);

  text(canvas, 'jail', { y: canvas.height * 0.95, size: 40, colour: '#e8e8e8' });

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'jail.png' })],
    allowedMentions: { parse: [] },
  });
}
