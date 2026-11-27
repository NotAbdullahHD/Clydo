import { sql } from './sqlite.js';

/**
 * reminders and timers.
 *
 * one table: they are the same thing with different words. a sweeper runs every
 * fifteen seconds, sends whatever has come due and deletes the row, so a fire is
 * once and only once even if a boot happens mid-sweep.
 */

const kinds = new Set(['reminder', 'timer']);

/** store one pending ping. returns its id, or null for an unknown kind. */
export function create({ userId, guildId = null, channelId, kind = 'reminder', text, at }) {
  if (!kinds.has(kind) || !userId || !channelId || !Number.isFinite(at)) return null;

  const result = sql()
    .prepare('INSERT INTO reminders (user_id, guild_id, channel_id, kind, text, at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(userId, guildId, channelId, kind, String(text ?? '').slice(0, 500), Math.round(at));

  return Number(result.lastInsertRowid);
}

/** everything one person is waiting on, soonest first. */
export const pending = (userId, kind = null) => (kind
  ? sql().prepare('SELECT * FROM reminders WHERE user_id = ? AND kind = ? ORDER BY at').all(userId, kind)
  : sql().prepare('SELECT * FROM reminders WHERE user_id = ? ORDER BY at').all(userId));

/** only the owner of a row can cancel it. */
export const cancel = (id, userId) => sql()
  .prepare('DELETE FROM reminders WHERE id = ? AND user_id = ?')
  .run(Number(id), userId).changes > 0;

export const due = (now = Date.now()) => sql().prepare('SELECT * FROM reminders WHERE at <= ? ORDER BY at').all(now);

/** the sweeper. safe to start once per process; the handle is unref'd. */
export function start(client, log = () => {}) {
  const sweep = async () => {
    for (const row of due()) {
      sql().prepare('DELETE FROM reminders WHERE id = ?').run(row.id);

      const channel = await client.channels.fetch(row.channel_id).catch(() => null);
      if (!channel?.isTextBased?.()) continue;

      const text = row.kind === 'timer' ? `timer done — ${row.text}` : row.text;

      await channel.send({ content: `<@${row.user_id}> ${text}`, allowedMentions: { users: [row.user_id] } }).catch(() => {});
    }
  };

  const timer = setInterval(() => { sweep().catch(() => {}); }, 15_000);
  timer.unref?.();

  sweep().catch(() => {});
  log('reminders: sweeping every 15s.');

  return timer;
}
