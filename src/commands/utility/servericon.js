import { image, say } from '../../lib/line.js';

/** `,servericon` — the icon at full size. */

export const name = 'servericon';

export async function prefix(message) {
  const icon = message.guild.iconURL({ size: 1024 });

  await message.reply(icon ? image(message.guild.name, icon) : say('this server has no icon.'));
}
