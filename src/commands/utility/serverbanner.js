import { image, say } from '../../lib/line.js';

/** `,serverbanner` — the banner, if the server ever uploaded one. */

export const name = 'serverbanner';

export async function prefix(message) {
  const banner = message.guild.bannerURL({ size: 1024 });

  await message.reply(banner ? image(message.guild.name, banner) : say('this server has no banner.'));
}
