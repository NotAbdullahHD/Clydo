import { AttachmentBuilder } from 'discord.js';
import { avatar, soften } from '../../lib/meme.js';

/** `,blur [@user]` — soft enough to be deniable. */

export const name = 'blur';

export async function prefix(message, args) {
  const target = message.mentions.users.first() ?? message.author;
  const asked = Number(args.find((arg) => /^\d+$/.test(arg)));
  const steps = Number.isFinite(asked) ? Math.min(8, Math.max(1, asked)) : 4;

  const canvas = await avatar(target);
  soften(canvas, steps);

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'blur.png' })],
    allowedMentions: { parse: [] },
  });
}
