import { AttachmentBuilder } from 'discord.js';
import { avatar, pixelate } from '../../lib/meme.js';

/** `,pixelate [@user] [block]` — the bigger the block, the less you can tell. */

export const name = 'pixelate';

export async function prefix(message, args) {
  const target = message.mentions.users.first() ?? message.author;
  const asked = Number(args.find((arg) => /^\d+$/.test(arg)));
  const block = Number.isFinite(asked) ? Math.min(64, Math.max(4, asked)) : 16;

  const canvas = await avatar(target);
  pixelate(canvas, block);

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'pixelate.png' })],
    allowedMentions: { parse: [] },
  });
}
