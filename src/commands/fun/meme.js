import { AttachmentBuilder } from 'discord.js';
import { avatar, text } from '../../lib/meme.js';

/**
 * `,meme top | bottom [@user]` — the picture is the avatar, the joke is yours.
 *
 * there are no template images in the repo, so the image is whoever you point at
 * and the words sit above and below them. split on `|`; one line alone becomes
 * the bottom caption, which is how most memes are written anyway.
 */

export const name = 'meme';

export async function prefix(message, args) {
  const target = message.mentions.users.first() ?? message.author;
  const words = args.filter((arg) => !arg.startsWith('<@')).join(' ').trim();

  if (!words) {
    await message.reply({
      embeds: [
        {
          color: 0x2b2d31,
          description: '› usage — `,meme top | bottom [@user]`\n• one line alone becomes the bottom caption.',
        },
      ],
      allowedMentions: { parse: [] },
    });
    return;
  }

  const [first, ...rest] = words.split('|').map((part) => part.trim()).filter(Boolean);
  const top = rest.length ? first : null;
  const bottom = rest.length ? rest.join(' | ') : first;

  const canvas = await avatar(target);

  if (top) text(canvas, top.slice(0, 60), { y: 54, size: 46 });
  text(canvas, bottom.slice(0, 60), { y: canvas.height - 54, size: 46 });

  await message.reply({
    files: [new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'meme.png' })],
    allowedMentions: { parse: [] },
  });
}
