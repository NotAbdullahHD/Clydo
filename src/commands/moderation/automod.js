import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { shape } from '../../lib/bridge.js';
import { facts, heading, payload, quiet, rule, shell } from '../../lib/card.js';
import { set } from '../../lib/config.js';
import { no, ok } from '../../lib/line.js';
import { blank, settings } from '../../lib/automod.js';

/**
 * `,automod` — three filters, one action each.
 */

export const name = 'automod';

const rules = ['invites', 'spam', 'caps'];

export const data = new SlashCommandBuilder()
  .setName('automod')
  .setDescription('invites, spam and caps')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((sub) => sub.setName('on').setDescription('turn all three filters on'))
  .addSubcommand((sub) => sub.setName('off').setDescription('turn all three filters off'))
  .addSubcommand((sub) => sub
    .setName('filter')
    .setDescription('one filter at a time')
    .addStringOption((option) => option
      .setName('filter')
      .setDescription('which one')
      .setRequired(true)
      .addChoices(...rules.map((rule) => ({ name: rule, value: rule }))))
    .addBooleanOption((option) => option.setName('on').setDescription('on or off').setRequired(true)));

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  const args = sub === 'filter'
    ? [interaction.options.getString('filter'), interaction.options.getBoolean('on') ? 'on' : 'off']
    : [sub];

  await prefix(shape(interaction, args), args);
}

async function status(message) {
  const state = settings(message.guild.id);

  const box = shell();
  heading(box, { title: 'automod', note: rules.filter((rule) => state[rule]).length + '/' + rules.length + ' on' });
  box.addSeparatorComponents(rule());
  box.addTextDisplayComponents(facts(rules.map((rule) => [rule, state[rule] ? 'on' : 'off'])));
  box.addTextDisplayComponents(quiet('a caught message is deleted and answered in one line. staff are exempt.'));

  await message.reply(payload(box));
}

export async function prefix(message, args) {
  if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
    await message.reply(no('you need manage server for that.'));;
    return;
  }

  const head = args[0]?.toLowerCase();
  const state = settings(message.guild.id);

  if (!head) {
    await status(message);
    return;
  }

  if (head === 'off') {
    await set(message.guild.id, 'automod', { invites: false, spam: false, caps: false });
    await message.reply(ok(message, 'all three filters off.'));;
    return;
  }

  if (head === 'on') {
    await set(message.guild.id, 'automod', blank());
    await message.reply(ok(message, 'all three filters on.'));;
    return;
  }

  if (rules.includes(head)) {
    const on = args[1]?.toLowerCase() !== 'off';

    await set(message.guild.id, 'automod', { ...state, [head]: on });
    await message.reply(ok(message, `${head} filter ${on ? 'on' : 'off'}.`));;
    return;
  }

  await message.reply(no('usage — `,automod <invites|spam|caps> [on|off]`, `,automod on`, `,automod off`'));;
}
