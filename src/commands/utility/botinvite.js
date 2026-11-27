import { say } from '../../lib/line.js';

/** `,botinvite` — the oauth link, administrator, because setting a bot up is sixty permissions. */

export const name = 'botinvite';
export const names = ['invite'];

export async function prefix(message, _args, client) {
  const url = `https://discord.com/oauth2/authorize?client_id=${client.user.id}&scope=bot%20applications.commands&permissions=8`;

  await message.reply(say(`[add me](<${url}>) — administrator, so nothing has to be ticked twice.`));
}
