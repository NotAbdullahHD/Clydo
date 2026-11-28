import { Events } from 'discord.js';
import { bumpMessage } from './activity.js';
import { sql } from './sqlite.js';

/**
 * levelling.
 *
 * nothing is guessed from a role name any more: the announcement channel, the
 * message and every reward role are stored per server, which is what the setup
 * card writes. xp is still earned by talking — a small random amount, no more
 * often than the configured cooldown — so somebody who spams cannot outrun
 * somebody who actually talks.
 *
 * the curve is the familiar one: 100 xp for level 1, 155 more for level 2, 220
 * more for level 3.
 */

export const maxRewards = 12;
export const placeholders = '{user} {level} {server}';

export const defaults = {
  channelId: null,
  message: '**{user}** reached level **{level}**.',
  xpMin: 15,
  xpMax: 25,
  cooldown: 60_000,
  enabled: true,
};

/** xp to go from `level` to `level + 1`. */
export const needed = (level) => 5 * level ** 2 + 50 * level + 100;

/** everything the levels below `level` cost, from zero. */
export function totalFor(level) {
  let sum = 0;
  for (let step = 0; step < level; step += 1) sum += needed(step);
  return sum;
}

export function levelOf(xp) {
  let level = 0;
  while (xp >= totalFor(level + 1)) level += 1;
  return level;
}

/* ── settings ─────────────────────────────────────────────── */

export function config(guildId) {
  const row = sql()
    .prepare('SELECT channel_id, message, xp_min, xp_max, cooldown, enabled FROM levelling WHERE guild_id = ?')
    .get(guildId);

  if (!row) return { ...defaults };

  return {
    channelId: row.channel_id,
    message: row.message || defaults.message,
    xpMin: row.xp_min,
    xpMax: row.xp_max,
    cooldown: row.cooldown,
    enabled: Boolean(row.enabled),
  };
}

export function save(guildId, patch) {
  const next = { ...config(guildId), ...patch };

  sql()
    .prepare(`
      INSERT INTO levelling (guild_id, channel_id, message, xp_min, xp_max, cooldown, enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (guild_id) DO UPDATE SET
        channel_id = excluded.channel_id,
        message = excluded.message,
        xp_min = excluded.xp_min,
        xp_max = excluded.xp_max,
        cooldown = excluded.cooldown,
        enabled = excluded.enabled
    `)
    .run(guildId, next.channelId, next.message, next.xpMin, next.xpMax, next.cooldown, next.enabled ? 1 : 0);

  return next;
}

/* ── rewards ──────────────────────────────────────────────── */

export function rewards(guildId) {
  return sql()
    .prepare('SELECT level, role_id FROM levelling_roles WHERE guild_id = ? ORDER BY level')
    .all(guildId)
    .map((row) => ({ level: row.level, roleId: row.role_id }));
}

export function setReward(guildId, level, roleId) {
  sql()
    .prepare(`
      INSERT INTO levelling_roles (guild_id, level, role_id) VALUES (?, ?, ?)
      ON CONFLICT (guild_id, level) DO UPDATE SET role_id = excluded.role_id
    `)
    .run(guildId, level, roleId);
}

export function dropReward(guildId, level) {
  sql().prepare('DELETE FROM levelling_roles WHERE guild_id = ? AND level = ?').run(guildId, level);
}

/* ── xp ───────────────────────────────────────────────────── */

const read = (guildId, userId) => sql()
  .prepare('SELECT xp, at FROM levelling_xp WHERE guild_id = ? AND user_id = ?')
  .get(guildId, userId) ?? { xp: 0, at: 0 };

export function profile(guildId, userId) {
  const row = read(guildId, userId);
  const level = levelOf(row.xp);
  const floor = totalFor(level);
  const span = needed(level);
  const into = row.xp - floor;

  const above = sql()
    .prepare('SELECT COUNT(*) AS n FROM levelling_xp WHERE guild_id = ? AND xp > ?')
    .get(guildId, row.xp)?.n ?? 0;

  return {
    xp: row.xp,
    level,
    into,
    span,
    rank: above + 1,
    percent: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
  };
}

/** one message worth of xp, or null while the cooldown is still running. */
export function award(guildId, userId, settings) {
  const now = Date.now();
  const row = read(guildId, userId);

  if (row.at && now - row.at < settings.cooldown) return null;

  const span = Math.max(0, settings.xpMax - settings.xpMin);
  const xp = row.xp + settings.xpMin + Math.floor(Math.random() * (span + 1));

  sql()
    .prepare(`
      INSERT INTO levelling_xp (guild_id, user_id, xp, at) VALUES (?, ?, ?, ?)
      ON CONFLICT (guild_id, user_id) DO UPDATE SET xp = excluded.xp, at = excluded.at
    `)
    .run(guildId, userId, xp, now);

  return { before: levelOf(row.xp), after: levelOf(xp), xp };
}

/** `{user} is level {level}` — one pass, no template engine. */
export function fill(template, { user, level, server }) {
  return String(template)
    .replaceAll('{user}', user)
    .replaceAll('{level}', String(level))
    .replaceAll('{server}', server);
}

/* ── the message hook ─────────────────────────────────────── */

async function grant(message, level) {
  const wanted = rewards(message.guildId).filter((reward) => reward.level <= level);
  if (!wanted.length || !message.member) return;

  for (const reward of wanted) {
    const role = message.guild.roles.cache.get(reward.roleId);
    if (!role || message.member.roles.cache.has(role.id)) continue;

    await message.member.roles.add(role, `level ${level}`).catch(() => {});
  }
}

async function announce(message, level, settings) {
  const where = (settings.channelId && message.guild.channels.cache.get(settings.channelId)) || message.channel;
  if (!where?.isTextBased()) return;

  const text = fill(settings.message, {
    user: `<@${message.author.id}>`,
    level,
    server: message.guild.name,
  });

  await where.send({ content: text, allowedMentions: { parse: ['users'] } }).catch(() => {});
}

export function watch(client) {
  client.on(Events.MessageCreate, async (message) => {
    if (!message.guild || message.author?.bot) return;

    try {
      bumpMessage(message.guildId, message.author.id);

      const settings = config(message.guildId);
      if (!settings.enabled) return;

      const result = award(message.guildId, message.author.id, settings);
      if (!result || result.after <= result.before) return;

      await grant(message, result.after);
      await announce(message, result.after, settings);
    } catch (error) {
      console.warn('[slink] level skipped —', error?.message ?? error);
    }
  });
}
