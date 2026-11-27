import { block, panel, section } from '../../lib/theme.js';
import { stamp } from '../../lib/time.js';

/** `,channelinfo [#channel]` — the channel you are in, or the one you name. */

export const name = 'channelinfo';

export async function prefix(message, args) {
  const channel = message.mentions.channels.first()
    ?? message.guild.channels.cache.get(args[0])
    ?? message.channel;

  const rows = [
    ['id', channel.id],
    ['type', String(channel.type)],
    ['category', channel.parent?.name ?? 'none'],
    ['created', stamp(channel.createdTimestamp)],
  ];

  if ('topic' in channel && channel.topic) rows.push(['topic', channel.topic.slice(0, 200)]);
  if ('nsfw' in channel) rows.push(['nsfw', channel.nsfw ? 'yes' : 'no']);
  if ('rateLimitPerUser' in channel) rows.push(['slowmode', channel.rateLimitPerUser ? `${channel.rateLimitPerUser}s` : 'off']);
  if ('userLimit' in channel) rows.push(['limit', channel.userLimit ? String(channel.userLimit) : 'unlimited']);

  await message.reply({
    embeds: [panel({ title: 'channelinfo', description: section({ heading: channel.name ?? 'thread', rows }) })],
  });
}
