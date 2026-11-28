import { report } from './errors.js';
import { sql } from './sqlite.js';

/**
 * an off-site copy of the store.
 *
 * sqlite keeps answering every command; now and then the whole thing is mirrored
 * into mongodb, so a panel reinstall or a dead node cannot take the data with it.
 * nothing reads from the copy — a restore is a copy back, not a query path.
 *
 * one document per table, `_id: 'latest'`, holding every row. replaceOne keeps it
 * idempotent, and the document is capped so a busy `activity` table can never
 * push past mongo's 16mb limit and fail the whole snapshot.
 *
 * off unless MONGO_URI is set. a snapshot failing never touches the bot: the
 * error is logged at most once every ten minutes and the next tick tries again.
 */

const LIMIT = 12_000_000;

const uri = () => process.env.MONGO_URI?.trim();

const minutes = () => {
  const value = Number(process.env.SNAPSHOT_MINUTES ?? 30);
  return Number.isFinite(value) ? value : 30;
};

let client = null;
let timer = null;
let lastError = 0;
let last = null;

/** node:sqlite hands back null-prototype rows; bson wants ordinary objects. */
const clean = (row) => ({ ...row });

async function connect() {
  if (client) return client;

  const { MongoClient } = await import('mongodb');
  const instance = new MongoClient(uri(), {
    appName: 'slink',
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
  });

  await instance.connect();
  client = instance;

  return client;
}

async function close() {
  if (!client) return;

  const instance = client;
  client = null;
  await instance.close().catch(() => {});
}

/** what the boot line and /status could report. */
export function status() {
  return { enabled: Boolean(uri()), every: minutes(), last };
}

/**
 * copy every table into mongo. returns `{ at, tables, rows }`, or null when the
 * copy is off or failed — never throws, because nothing about a backup is worth
 * taking the bot down for.
 */
export async function save(reason = 'interval') {
  if (!uri()) return null;

  try {
    const handle = await connect();
    const db = handle.db();
    const tables = sql()
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((row) => row.name);

    const at = new Date();
    let rows = 0;
    let dropped = 0;

    for (const table of tables) {
      let data = sql().prepare(`SELECT * FROM "${table}"`).all().map(clean);
      let cut = 0;

      while (data.length && JSON.stringify(data).length > LIMIT) {
        cut = data.length - Math.floor(data.length / 2);
        data = data.slice(0, Math.floor(data.length / 2));
      }

      rows += data.length;
      dropped += cut;

      await db.collection(table).replaceOne(
        { _id: 'latest' },
        { _id: 'latest', table, rows: data.length, dropped, saved_at: at, reason, data },
        { upsert: true },
      );
    }

    await db.collection('meta').replaceOne(
      { _id: 'latest' },
      { _id: 'latest', bot: 'slink', tables: tables.length, rows, dropped, saved_at: at, reason, every: minutes() },
      { upsert: true },
    );

    last = { at, tables: tables.length, rows };
    return last;
  } catch (error) {
    const now = Date.now();

    if (now - lastError > 600_000) {
      lastError = now;
      report('snapshot', error);
    }

    await close();
    return null;
  }
}

/** begin the interval. safe to call with no uri — it just says it is off. */
export function start(log) {
  const every = minutes();

  if (!uri()) {
    log('snapshots: off (no MONGO_URI).');
    return;
  }

  if (every <= 0) {
    log('snapshots: off (SNAPSHOT_MINUTES=0).');
    return;
  }

  save('boot').then((result) => {
    if (result) log(`snapshot: ${result.rows} row(s) in ${result.tables} table(s) copied at boot.`);
    else log('snapshot: the first copy failed — it will retry on the interval.');
  });

  timer = setInterval(() => {
    save('interval').then((result) => {
      if (result) log(`snapshot: ${result.rows} row(s) in ${result.tables} table(s).`);
    });
  }, every * 60_000);

  // a backup timer must never be the reason the process cannot exit.
  timer.unref?.();

  log(`snapshots: every ${every} min → mongodb.`);
}

/** stop the interval, take one last copy, close the client. */
export async function stop(log = null) {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  const result = await save('shutdown');

  if (result && log) log(`snapshot: ${result.rows} row(s) on shutdown.`);

  await close();
  return result;
}
