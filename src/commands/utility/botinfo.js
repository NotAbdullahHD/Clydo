import { version as library } from 'discord.js';
import { block, entry, panel, section } from '../../lib/theme.js';
import { human } from '../../lib/time.js';

/** `,botinfo` — what it is running on, and how much of it is left. */

export const name = 'botinfo';
export const names = ['status', 'about'];

export async function prefix(message, _args, client) {
  const users = client.guilds.cache.reduce((total, guild) => total + (guild.memberCount ?? 0), 0);
  const memory = Math.round(process.memoryUsage().rss / 1024 / 1024);

  await message.reply({
    embeds: [
      panel({
        title: 'botinfo',
        description: block(
          section({
            heading: 'runtime',
            rows: [
              ['ping', `${Math.round(client.ws.ping)}ms`],
              ['uptime', human(client.uptime ?? 0)],
              ['memory', `${memory} mb`],
            ],
          }),
          section({
            heading: 'versions',
            rows: [
              ['node', process.version],
              ['discord.js', library],
            ],
          }),
          section({
            heading: 'reach',
            rows: [
              ['servers', String(client.guilds.cache.size)],
              ['users', String(users)],
              ['commands', String(client.commands.size)],
            ],
          }),
        ),
        footer: `${client.user.username} — ${client.user.id}`,
      }),
    ],
  });
}
