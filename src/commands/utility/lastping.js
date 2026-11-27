import { say } from '../../lib/line.js';

/** `,lastping` — the gateway number plus one real roundtrip to discord. */

export const name = 'lastping';

export async function prefix(message, _args, client) {
  const started = Date.now();
  const fresh = await client.users.fetch(message.author.id, { force: true }).catch(() => null);
  const roundtrip = Date.now() - started;

  await message.reply(say(
    `gateway **${Math.round(client.ws.ping)}ms** · api **${fresh ? `${roundtrip}ms` : 'failed'}**`,
  ));
}
