import { stamp } from '../../lib/time.js';
import { card } from '../../lib/view.js';

/** `,channelinfo [#channel]` — the channel you are in, or the one you name. */

export const name = 'channelinfo';

export async function prefix(message, args) {
  const channel = message.mentions.channels.first()
    ?? message.guild.channels.cache.get(args[0])
    ?? message.channel;

  const facts = [
    ['id', channel.id],
    ['type', String(channel.type)],
    ['category', channel.parent?.name ?? 'none'],
    ['created', stamp(channel.createdTimestamp)],
  ];

  const settings = [];
  if ('topic' in channel && channel.topic) settings.push(['topic', channel.topic.slice(0, 200)]);
  if ('nsfw' in channel) settings.push(['nsfw', channel.nsfw ? 'yes' : 'no']);
  if ('rateLimitPerUser' in channel) settings.push(['slowmode', channel.rateLimitPerUser ? `${channel.rateLimitPerUser}s` : 'off']);
  if ('userLimit' in channel) settings.push(['limit', channel.userLimit ? String(channel.userLimit) : 'unlimited']);

  await message.reply(card({
    title: channel.name ?? 'thread',
    note: `#${channel.name ?? 'thread'} · channelinfo`,
    groups: [
      { label: 'channel', rows: facts },
      settings.length ? { label: 'settings', rows: settings } : null,
    ].filter(Boolean),
  }));
}
