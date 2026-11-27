import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { block, entry, panel, row } from '../../lib/theme.js';

/** `,deathmatch [@user]` — two health bars, three moves, no strategy required. */

export const name = 'deathmatch';

const hit = (low, high) => low + Math.floor(Math.random() * (high - low + 1));

const hp = (value) => {
  const filled = Math.max(0, Math.round(value / 10));
  return `${'█'.repeat(filled)}${'░'.repeat(10 - filled)} ${Math.max(0, value)}`;
};

const moves = () => new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId('dm:quick').setLabel('quick hit').setStyle(ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId('dm:heavy').setLabel('heavy hit').setStyle(ButtonStyle.Danger),
  new ButtonBuilder().setCustomId('dm:heal').setLabel('patch up').setStyle(ButtonStyle.Success),
);

export async function prefix(message) {
  const rival = message.mentions.users.first() ?? message.client.user;
  const me = { name: message.author.username, hp: 100 };
  const them = { name: rival.username, hp: 100 };
  let turn = 0;

  const view = (note) => panel({
    title: 'deathmatch',
    description: block(
      row(me.name, hp(me.hp)),
      row(them.name, hp(them.hp)),
      entry(note?.label ?? 'turn', note?.value ?? `${turn + 1}`),
    ),
  });

  const msg = await message.reply({ embeds: [view()], components: [moves()], allowedMentions: { parse: [] } });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 120_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({ content: 'this match is not yours.', ephemeral: true });
      return;
    }

    const choice = press.customId.split(':')[1];
    const lines = [];

    if (choice === 'quick') {
      const damage = hit(8, 16);
      them.hp -= damage;
      lines.push(`${me.name} lands a quick hit for **${damage}**.`);
    } else if (choice === 'heavy') {
      if (Math.random() < 0.45) {
        lines.push(`${me.name} swings heavy and misses.`);
      } else {
        const damage = hit(22, 38);
        them.hp -= damage;
        lines.push(`${me.name} lands a heavy hit for **${damage}**.`);
      }
    } else {
      const healed = hit(10, 20);
      me.hp = Math.min(100, me.hp + healed);
      lines.push(`${me.name} patches up for **${healed}**.`);
    }

    if (them.hp <= 0) {
      await press.update({ embeds: [view({ label: 'result', value: `**${me.name} wins.**` })], components: [moves()] });
      collector.stop('over');
      return;
    }

    const damage = hit(6, 18);
    me.hp -= damage;
    lines.push(`${them.name} answers for **${damage}**.`);

    if (me.hp <= 0) {
      await press.update({ embeds: [view({ label: 'result', value: `**${them.name} wins.**` })], components: [moves()] });
      collector.stop('over');
      return;
    }

    turn += 1;
    await press.update({ embeds: [view({ label: 'last exchange', value: lines.join(' ') })], components: [moves()] });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ components: [] }).catch(() => {});
  });
}
