import {
  ActionRowBuilder,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from 'discord.js';
import { of as aliasOf } from '../../lib/alias.js';
import { get as appearance } from '../../lib/appearance.js';
import { open as openBrowser } from '../../lib/browser.js';
import { facts, heading, listing, payload, quiet, rule, shell, text } from '../../lib/card.js';
import { prefixFor } from '../../lib/prefix.js';

/**
 * /help and ,help — one card, laid out like a help centre.
 *
 * the home page is three short blocks: what to type, how big the bot is, and the
 * modules. a module page is a breadcrumb, one line about the module, then the
 * commands themselves, wrapped a few to a line so a big module does not turn into
 * a wall. no emoji and no icons — the modules are names, because that is the only
 * thing they have in common.
 */

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('list everything slink can do');

export const names = ['h', 'commands'];

const home = 'home';

/** one line per module, so a page reads like a table of contents. */
const blurbs = {
  economy: 'orbs, the shop and the daily.',
  fun: 'games, rates, images and reactions.',
  honeypot: 'the trap for spam bots.',
  levelling: 'xp, levels and the reward ladder.',
  moderation: 'warnings, purges and the mod tools.',
  utility: 'server info, settings and panels.',
};

const describe = (client, name) => client.about?.get(name)
  ?? client.commands.get(name)?.data?.description
  ?? (typeof client.commands.get(name)?.prefix === 'function' ? 'prefix command' : '');

function grouped(client) {
  const map = new Map();

  for (const name of client.commands.keys()) {
    const category = client.categories?.get(name) ?? 'core';
    if (!map.has(category)) map.set(category, []);
    map.get(category).push(name);
  }

  return map;
}

/** names, wrapped eight to a line — the closest text has to columns. */
function columns(names, per = 8) {
  const lines = [];

  for (let offset = 0; offset < names.length; offset += per) {
    lines.push(names.slice(offset, offset + per).map((name) => `\`${name}\``).join('  '));
  }

  return lines;
}

export function build(client, selected = home, look = null, guildId = null) {
  const mark = prefixFor(guildId);
  const modules = grouped(client);
  const total = client.commands.size;
  const at = selected === home;
  const list = [...(modules.get(selected) ?? [])].sort();
  const order = [...modules.keys()].sort();
  const page = at ? 1 : order.indexOf(selected) + 2;

  const box = shell();

  if (at) {
    heading(box, { title: 'slink help centre' });
    box.addTextDisplayComponents(text('browse the commands, or pick a module to see what is in it.'));
    box.addSeparatorComponents(rule());
    box.addTextDisplayComponents(listing([
      `type \`${mark}help <module>\` for a module, \`${mark}help <command>\` for one`,
      `latency ${Math.max(0, Math.round(client.ws.ping))}ms  ·  ${total} commands  ·  ${modules.size} modules`,
    ]));
    box.addSeparatorComponents(rule());
    box.addTextDisplayComponents(text('### modules'));
    box.addTextDisplayComponents(listing(order.map((module) => `${module}  ·  ${(modules.get(module) ?? []).length}`)));
  } else {
    heading(box, { title: `help › ${selected}` });
    box.addTextDisplayComponents(quiet(`${list.length} command${list.length === 1 ? '' : 's'}  ·  ${blurbs[selected] ?? 'commands in this module'}`));
    box.addSeparatorComponents(rule());
    box.addTextDisplayComponents(listing(columns(list)));
    if (!list.length) box.addTextDisplayComponents(quiet('nothing here yet.'));
  }

  if (at && look?.bio) box.addTextDisplayComponents(quiet(look.bio));

  box.addTextDisplayComponents(quiet(`page ${page} of ${order.length + 1}  ·  prefix ${mark}  ·  ${mark}help ${at ? '<module>' : '<command>'}`));

  const menu = new StringSelectMenuBuilder()
    .setCustomId('help:module')
    .setPlaceholder('pick a module')
    .addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel('home')
        .setDescription(`${total} commands, ${modules.size} modules`)
        .setValue(home),
      ...order.map((module) => new StringSelectMenuOptionBuilder()
        .setLabel(module)
        .setDescription(`${(modules.get(module) ?? []).length} commands`)
        .setValue(module)),
    );

  box.addActionRowComponents(new ActionRowBuilder().addComponents(menu));

  return payload(box);
}

function detail(client, name, guildId = null) {
  const command = client.commands.get(name);
  if (!command) return null;

  const mark = prefixFor(guildId);
  const module = client.categories?.get(name) ?? 'core';
  const usage = command.data ? `/${name}` : `${mark}${name}`;
  const shorts = [
    ...(command.names ?? []).filter((short) => short !== name),
    ...(guildId ? aliasOf(guildId, name) : []),
  ];

  const box = shell();
  heading(box, { title: `help › ${name}` });
  box.addTextDisplayComponents(quiet(module));
  box.addSeparatorComponents(rule());
  box.addTextDisplayComponents(facts([
    ['usage', `\`${usage}\``],
    ['does', describe(client, name) || 'nothing documented'],
    shorts.length ? ['also', shorts.map((short) => `\`${mark}${short}\``).join('  ')] : null,
  ]));

  return payload(box);
}

function live(message, client, userId, look = null) {
  const collector = message.createMessageComponentCollector({
    filter: (press) => press.user.id === userId,
    time: 120_000,
  });

  collector.on('collect', async (press) => {
    await press.update(build(client, press.values?.[0] ?? home, look, message.guildId ?? null));
  });
}

export async function execute(interaction) {
  const look = interaction.guildId ? await appearance(interaction.guildId) : null;
  const reply = await interaction.reply({ ...build(interaction.client, home, look, interaction.guildId ?? null), fetchReply: true });
  live(reply, interaction.client, interaction.user.id, look);
}

export async function prefix(message, args) {
  const name = args[0]?.toLowerCase();

  if (name) {
    const found = detail(message.client, name, message.guildId ?? null);

    if (!found) {
      await openBrowser(message, name);
      return;
    }

    await message.reply({ ...found, allowedMentions: { parse: [] } });
    return;
  }

  const look = message.guild ? await appearance(message.guild.id) : null;
  const sent = await message.reply(build(message.client, home, look, message.guildId ?? null));
  live(sent, message.client, message.author.id, look);
}
