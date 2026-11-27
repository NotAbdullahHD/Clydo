import { PermissionFlagsBits } from 'discord.js';
import { say } from '../../lib/line.js';
import { prefix as fallback, prefixFor } from '../../lib/prefix.js';
import { set as setSetting } from '../../lib/config.js';

/**
 * `,prefix set !`
 *
 * one character per server, stored in the config table and read by the router on
 * every message. `reset` deletes the row, which puts the environment's prefix
 * back — the bot's own `,` unless it was started with something else.
 */

export const name = 'prefix';

export async function prefix(message, args) {
  const active = prefixFor(message.guildId);
  const sub = (args[0] ?? '').toLowerCase();

  if (!sub) {
    await message.reply(say(`this server answers to \`${active}\`.`));
    return;
  }

  if (!message.member?.permissions.has(PermissionFlagsBits.ManageGuild)) {
    await message.reply(say('you need **manage server** to change the prefix.'));
    return;
  }

  if (sub === 'reset') {
    setSetting(message.guildId, 'prefix', null);
    await message.reply(say(`back to \`${fallback}\`.`));
    return;
  }

  if (sub !== 'set') {
    await message.reply(say('usage: `,prefix set !` or `,prefix reset`.'));
    return;
  }

  const wanted = args[1];

  if (!wanted || wanted.length > 3 || /\s/.test(wanted)) {
    await message.reply(say('one to three characters, no spaces.'));
    return;
  }

  setSetting(message.guildId, 'prefix', wanted);
  await message.reply(say(`prefix is now \`${wanted}\` — \`${wanted}help\` still works.`));
}
