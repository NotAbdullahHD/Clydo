import { Events } from 'discord.js';
import { bumpMessage } from './activity.js';
import { sql } from './sqlite.js';

/**
 * levelling.
 *
 * the defaults are arcane's, since that is the bot people already know: the
 * linear curve `(level * 100) + 75`, 15–40 xp a message, a one minute cooldown
 * and no ceiling. everything is stored per server, so `,levelling config` can
 * change any of it without a dashboard.
 */

export const maxRewards = 12;
export const placeholders = '{user} {level} {server}';

/** the three curves arcane documents, `needed` being the xp from n to n + 1. */
export const curves = {
  linear: {
    label: 'linear',
    note: '(level × 100) + 75',
    needed: (level, multiplier) => Math.round((level * 100 + 75) * multiplier),
  },
  exponential: {
    label: 'exponential',
    note: '5 × level² + level × 50 + 75',
    needed: (level, multiplier) => Math.round((5 * level ** 2 + level * 50 + 75) * multiplier),
  },
  flat: {
    label: 'flat',
    note: '1000 every level',
    needed: (_level, multiplier) => Math.round(1000 * multiplier),
  },
};

export const defaults = {
  channelId: null,
  message: '{user} reached level **{level}**. gg!',
  xpMin: 15,
  xpMax: 40,
  cooldown: 60_000,
  enabled: true,
  curve: 'linear',
  multiplier: 1,
};

const curveOf = (name) => curves[String(name ?? '').toLowerCase()] ?? curves.linear;

/** xp to go from `level` to `level + 1`. */
export const needed = (level, settings = defaults) => curveOf(settings.curve).needed(level, settings.multiplier);

/** everything the levels below `level` cost, from zero. */
export function totalFor(level, settings = defaults) {
  let sum = 0;
  for (let step = 0; step < level; step += 1) sum += needed(step, settings);
  return sum;
}

export function levelOf(xp, settings = defaults) {
  let level = 0;
  while (level < 1000 && xp >= totalFor(level + 1, settings)) level += 1;
  return level;
}

/* ── settings ─────────────────────────────────────────────── */

export function config(guildId) {
  const row = sql()
    .prepare('SELECT channel_id, message, xp_min, xp_max, cooldown, enabled, curve, multiplier FROM levelling WHERE guild_id = ?')
    .get(guildId);

  if (!row) return { ...defaults };

  return {
    channelId: row.channel_id,
    message: row.message || defaults.message,
    xpMin: row.xp_min,
    xpMax: row.xp_max,
    cooldown: row.cooldown,
    enabled: Boolean(row.enabled),
    curve: row.curve || defaults.curve,
    multiplier: row.multiplier || 1,
  };
}

export function save(guildId, patch) {
  const next = { ...config(guildId), ...patch };

  sql()
    .prepare(`
      INSERT INTO levelling (guild_id, channel_id, message, xp_min, xp_max, cooldown, enabled, curve, multiplier)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (guild_id) DO UPDATE SET
        channel_id = excluded.channel_id,
        message = excluded.message,
        xp_min = excluded.xp_min,
        xp_max = excluded.xp_max,
        cooldown = excluded.cooldown,
        enabled = excluded.enabled,
        curve = excluded.curve,
        multiplier = excluded.multiplier
    `)
    .run(
      guildId,
      next.channelId,
      next.message,
      next.xpMin,
      next.xpMax,
      next.cooldown,
      next.enabled ? 1 : 0,
      next.curve,
      next.multiplier,
    );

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

/* ── blacklist ────────────────────────────────────────────── */

export function blacklist(guildId) {
  return sql()
    .prepare('SELECT kind, target_id FROM levelling_blacklist WHERE guild_id = ? ORDER BY kind, target_id')
    .all(guildId)
    .map((row) => ({ kind: row.kind, targetId: row.target_id }));
}

export function block(guildId, kind, targetId) {
  sql()
    .prepare('INSERT INTO levelling_blacklist (guild_id, kind, target_id) VALUES (?, ?, ?) ON CONFLICT (guild_id, kind, target_id) DO NOTHING')
    .run(guildId, kind, targetId);
}

export function unblock(guildId, kind, targetId) {
  sql()
    .prepare('DELETE FROM levelling_blacklist WHERE guild_id = ? AND kind = ? AND target_id = ?')
    .run(guildId, kind, targetId);
}

/** is this person, channel or role excluded from earning? */
export function blocked(guildId, { channelId, userId, roleIds = [] }) {
  const entries = blacklist(guildId);
  if (!entries.length) return false;

  return entries.some((entry) => {
    if (entry.kind === 'channel') return entry.targetId === channelId;
    if (entry.kind === 'user') return entry.targetId === userId;
    if (entry.kind === 'role') return roleIds.includes(entry.targetId);
    return false;
  });
}

/* ── xp ───────────────────────────────────────────────────── */

const read = (guildId, userId) => sql()
  .prepare('SELECT xp, at FROM levelling_xp WHERE guild_id = ? AND user_id = ?')
  .get(guildId, userId) ?? { xp: 0, at: 0 };

export function profile(guildId, userId) {
  const settings = config(guildId);
  const row = read(guildId, userId);
  const level = levelOf(row.xp, settings);
  const floor = totalFor(level, settings);
  const span = needed(level, settings);
  const into = row.xp - floor;

  const above = sql()
    .prepare('SELECT COUNT(*) AS n FROM levelling_xp WHERE guild_id = ? AND xp > ?')
    .get(guildId, row.xp)?.n ?? 0;

  const counted = sql()
    .prepare('SELECT COUNT(*) AS n FROM levelling_xp WHERE guild_id = ? AND xp > 0')
    .get(guildId)?.n ?? 0;

  return {
    xp: row.xp,
    level,
    into,
    span,
    rank: above + 1,
    counted,
    percent: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
    share: counted > 0 ? Math.max(1, Math.round(((above + 1) / counted) * 100)) : 100,
  };
}

/** one message worth of xp, or null while the cooldown is still running. */
export function award(guildId, userId, settings = config(guildId)) {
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

  return { before: levelOf(row.xp, settings), after: levelOf(xp, settings), xp };
}

/* ── housekeeping ─────────────────────────────────────────── */

/** `{user} is level {level}` — one pass, no template engine. */
export function fill(template, { user, level, server }) {
  return String(template)
    .replaceAll('{user}', user)
    .replaceAll('{level}', String(level))
    .replaceAll('{server}', server);
}

export function setXp(guildId, userId, xp) {
  const value = Math.max(0, Math.round(xp));

  sql()
    .prepare(`
      INSERT INTO levelling_xp (guild_id, user_id, xp, at) VALUES (?, ?, ?, ?)
      ON CONFLICT (guild_id, user_id) DO UPDATE SET xp = excluded.xp
    `)
    .run(guildId, userId, value, 0);

  return value;
}

export const resetUser = (guildId, userId) => sql()
  .prepare('DELETE FROM levelling_xp WHERE guild_id = ? AND user_id = ?')
  .run(guildId, userId).changes;

export const resetGuild = (guildId) => sql()
  .prepare('DELETE FROM levelling_xp WHERE guild_id = ?')
  .run(guildId).changes;

/** the highest xp in the server, one row per member. */
export function leaderboard(guildId, limit = 100) {
  const settings = config(guildId);

  return sql()
    .prepare('SELECT user_id, xp FROM levelling_xp WHERE guild_id = ? AND xp > 0 ORDER BY xp DESC, user_id ASC LIMIT ?')
    .all(guildId, limit)
    .map((row, index) => ({
      rank: index + 1,
      userId: row.user_id,
      xp: row.xp,
      level: levelOf(row.xp, settings),
    }));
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

export async function announce(guild, memberId, level, settings = config(guild.id)) {
  const where = (settings.channelId && guild.channels.cache.get(settings.channelId)) || null;
  const target = where ?? null;

  const text = fill(settings.message, {
    user: `<@${memberId}>`,
    level,
    server: guild.name,
  });

  if (!target?.isTextBased()) return null;

  return target.send({ content: text, allowedMentions: { parse: ['users'] } }).catch(() => null);
}

export function watch(client) {
  client.on(Events.MessageCreate, async (message) => {
    if (!message.guild || message.author?.bot) return;

    try {
      bumpMessage(message.guildId, message.author.id);

      const settings = config(message.guildId);
      if (!settings.enabled) return;

      const roleIds = [...(message.member?.roles?.cache?.keys?.() ?? [])];
      if (blocked(message.guildId, { channelId: message.channelId, userId: message.author.id, roleIds })) return;

      const result = award(message.guildId, message.author.id, settings);
      if (!result || result.after <= result.before) return;

      await grant(message, result.after);

      const where = (settings.channelId && message.guild.channels.cache.get(settings.channelId)) || message.channel;
      if (!where?.isTextBased()) return;

      await where.send({
        content: fill(settings.message, {
          user: `<@${message.author.id}>`,
          level: result.after,
          server: message.guild.name,
        }),
        allowedMentions: { parse: ['users'] },
      }).catch(() => {});
    } catch (error) {
      console.warn('[slink] level skipped —', error?.message ?? error);
    }
  });
}
