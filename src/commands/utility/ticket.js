import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { shape } from '../../lib/bridge.js';
import { facts, heading, payload, rule, shell } from '../../lib/card.js';
import { confirm } from '../../lib/confirm.js';
import { set } from '../../lib/config.js';
import { no, ok, say } from '../../lib/line.js';
import { panel, settings } from '../../lib/tickets.js';

/**
 * `,ticket setup #channel` — one panel, private threads.
 */

export const name = 'ticket';
export const names = ['tickets', 'support'];

/** closing is for the member who opened the thread too, so no default permission. */
export const data = new SlashCommandBuilder()
  .setName('ticket')
  .setDescription('one panel, private threads')
  .addSubcommand((sub) => sub
    .setName('setup')
    .setDescription('post the panel')
    .addChannelOption((option) => option.setName('channel').setDescription('where the panel goes')))
  .addSubcommand((sub) => sub.setName('close').setDescription('close this ticket thread'))
  .addSubcommand((sub) => sub.setName('off').setDescription('take the panel down'));

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  const channel = interaction.options.getChannel('channel');

  await prefix(shape(interaction, [sub], { channel }), [sub]);
}

async function status(message) {
  const state = settings(message.guild.id);

  const box = shell();
  heading(box, { title: 'ticket', note: state.channelId ? 'on' : 'off' });
  box.addSeparatorComponents(rule());
  box.addTextDisplayComponents(facts([
    ['panel', state.channelId ? `<#${state.channelId}>` : 'none'],
    ['threads', 'private, one per member'],
  ]));

  await message.reply({ ...payload(box), allowedMentions: { parse: [] } });
}

export async function prefix(message, args) {
  const head = args[0]?.toLowerCase();
  const state = settings(message.guild.id);

  if (head === 'close') {
    if (!message.channel.isThread()) {
      await message.reply(no('this is not a ticket thread.'));;
      return;
    }

    await confirm(message, {
      title: 'ticket',
      question: 'close this thread?',
      detail: 'it is locked and archived, not deleted.',
      yes: 'close',
      onConfirm: async (press) => {
        await press.editReply(say('closing this thread.'));;
        await message.channel.setLocked(true).catch(() => {});
        await message.channel.setArchived(true).catch(() => {});
      },
    });
    return;
  }

  if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
    await message.reply(no('you need manage server for that.'));;
    return;
  }

  if (!head || head === 'status') {
    await status(message);
    return;
  }

  if (head === 'off') {
    await set(message.guild.id, 'tickets', { channelId: null, panelId: null });
    await message.reply(ok(message, 'ticket panel off.'));;
    return;
  }

  if (head === 'setup') {
    const channel = message.mentions.channels?.first?.() ?? message.channel;

    if (state.panelId) {
      const old = await channel.messages.fetch(state.panelId).catch(() => null);
      await old?.delete().catch(() => {});
    }

    const sent = await channel.send(panel());
    await set(message.guild.id, 'tickets', { channelId: channel.id, panelId: sent.id });

    await message.reply(ok(message, `panel posted in <#${channel.id}>.`));;
    return;
  }

  await status(message);
}
