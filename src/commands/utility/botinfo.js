import { version as library } from 'discord.js';
import { card } from '../../lib/view.js';
import { human } from '../../lib/time.js';

/** `,botinfo` — what it is running on, and how much of it is left. */

export const name = 'botinfo';
export const names = ['status', 'about'];

export async function prefix(message, _args, client) {
  const users = client.guilds.cache.reduce((total, guild) => total + (guild.memberCount ?? 0), 0);
  const memory = Math.round(process.memoryUsage().rss / 1024 / 1024);

  await message.reply(card({
    title: 'botinfo',
    note: `${client.user.username} · ${client.guilds.cache.size} servers`,
    avatar: client.user.displayAvatarURL({ size: 128 }),
    groups: [
      {
        label: 'runtime',
        rows: [
          ['ping', `${Math.round(client.ws.ping)}ms`],
          ['uptime', human(client.uptime ?? 0)],
          ['memory', `${memory} mb`],
        ],
      },
      {
        label: 'versions',
        rows: [
          ['node', process.version],
          ['discord.js', library],
        ],
      },
      {
        label: 'reach',
        rows: [
          ['users', String(users)],
          ['commands', String(client.commands.size)],
        ],
      },
    ],
    footer: `${client.user.id} · prefix ${','}`,
  }));
}
