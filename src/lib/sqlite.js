import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * the store.
 *
 * one sqlite file under data/, opened once at boot and written synchronously —
 * the bot answers a command in milliseconds, so there is nothing to gain from
 * async plumbing and a lot to lose from read-modify-write races. every table is
 * keyed the way its json file was, so the import below is a straight copy.
 */

const file = () => path.join(process.cwd(), 'data', 'slink.db');

const schema = `
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 4000;

  CREATE TABLE IF NOT EXISTS counts (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (guild_id, user_id)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS guilds (
    guild_id TEXT PRIMARY KEY,
    enabled INTEGER NOT NULL DEFAULT 1,
    banned TEXT NOT NULL DEFAULT '[]'
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS awards (
    guild_id TEXT NOT NULL,
    message_id TEXT NOT NULL,
    reactor_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    at INTEGER NOT NULL,
    PRIMARY KEY (guild_id, message_id, reactor_id)
  ) WITHOUT ROWID;

  CREATE INDEX IF NOT EXISTS awards_at ON awards (at);

  CREATE TABLE IF NOT EXISTS economy (
    user_id TEXT PRIMARY KEY,
    name TEXT,
    wallet INTEGER NOT NULL DEFAULT 0,
    bank INTEGER NOT NULL DEFAULT 0,
    inventory TEXT NOT NULL DEFAULT '{}',
    daily_at INTEGER NOT NULL DEFAULT 0,
    daily_streak INTEGER NOT NULL DEFAULT 0,
    work_at INTEGER NOT NULL DEFAULT 0,
    beg_at INTEGER NOT NULL DEFAULT 0,
    bonus_at INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS family (
    user_id TEXT PRIMARY KEY,
    partner_id TEXT,
    parent TEXT,
    children TEXT NOT NULL DEFAULT '[]'
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS honeypot (
    guild_id TEXT PRIMARY KEY,
    enabled INTEGER NOT NULL DEFAULT 0,
    channel_id TEXT,
    notice_id TEXT,
    punishment TEXT NOT NULL DEFAULT 'ban',
    message TEXT,
    counts TEXT NOT NULL DEFAULT '{}'
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS afk (
    user_id TEXT PRIMARY KEY,
    is_afk INTEGER NOT NULL DEFAULT 0,
    reason TEXT,
    at INTEGER
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS appearance (
    guild_id TEXT PRIMARY KEY,
    avatar TEXT,
    banner TEXT,
    bio TEXT
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS lastfm (
    user_id TEXT PRIMARY KEY,
    username TEXT NOT NULL
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS scores (
    feature TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    username TEXT,
    score INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (feature, guild_id, user_id)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS config (
    guild_id TEXT NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (guild_id, key)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS starboards (
    guild_id TEXT NOT NULL,
    message_id TEXT NOT NULL,
    board_id TEXT NOT NULL,
    PRIMARY KEY (guild_id, message_id)
  ) WITHOUT ROWID;

  DROP TABLE IF EXISTS levels;

  CREATE TABLE IF NOT EXISTS levelling (
    guild_id TEXT PRIMARY KEY,
    channel_id TEXT,
    message TEXT,
    xp_min INTEGER NOT NULL DEFAULT 15,
    xp_max INTEGER NOT NULL DEFAULT 40,
    cooldown INTEGER NOT NULL DEFAULT 60000,
    enabled INTEGER NOT NULL DEFAULT 1,
    curve TEXT NOT NULL DEFAULT 'linear',
    multiplier REAL NOT NULL DEFAULT 1
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS levelling_blacklist (
    guild_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    target_id TEXT NOT NULL,
    PRIMARY KEY (guild_id, kind, target_id)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS levelling_roles (
    guild_id TEXT NOT NULL,
    level INTEGER NOT NULL,
    role_id TEXT NOT NULL,
    PRIMARY KEY (guild_id, level)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS levelling_xp (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0,
    at INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (guild_id, user_id)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS activity (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    day TEXT NOT NULL,
    messages INTEGER NOT NULL DEFAULT 0,
    voice INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (guild_id, user_id, day)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS voice (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    seconds INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (guild_id, user_id)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS paint (
    scope TEXT NOT NULL,
    id TEXT NOT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (scope, id)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS jail (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    roles TEXT NOT NULL DEFAULT '[]',
    at INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (guild_id, user_id)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS afk_pings (
    user_id TEXT NOT NULL,
    from_id TEXT NOT NULL,
    channel_id TEXT,
    at INTEGER NOT NULL,
    PRIMARY KEY (user_id, from_id, at)
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS fm (
    user_id TEXT PRIMARY KEY,
    template TEXT,
    reactions TEXT NOT NULL DEFAULT '[]',
    crown TEXT,
    crown_plays INTEGER NOT NULL DEFAULT 0,
    crown_at INTEGER NOT NULL DEFAULT 0
  ) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    guild_id TEXT,
    channel_id TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'reminder',
    text TEXT NOT NULL,
    at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS reminders_at ON reminders (at);
`;

/**
 * columns that arrived after a table was already on somebody's disk.
 *
 * `CREATE TABLE IF NOT EXISTS` never adds one, so the store checks what it has
 * and alters the difference on boot.
 */
const additions = {
  levelling: {
    curve: "TEXT NOT NULL DEFAULT 'linear'",
    multiplier: 'REAL NOT NULL DEFAULT 1',
  },
};

function migrate(handle) {
  for (const [table, columns] of Object.entries(additions)) {
    const have = new Set(handle.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name));

    for (const [column, definition] of Object.entries(columns)) {
      if (!have.has(column)) handle.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  }
}

let database = null;

/** open (and create) the store. safe to call more than once. */
export function open() {
  if (database) return database;

  mkdirSync(path.dirname(file()), { recursive: true });

  database = new DatabaseSync(file());
  database.exec(schema);
  migrate(database);

  return database;
}

/** the connection, opening it on first use. */
export const sql = () => database ?? open();

export function close() {
  database?.close();
  database = null;
}
