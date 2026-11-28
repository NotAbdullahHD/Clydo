import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags } from 'discord.js';

/** `,russian-roulette` — six chambers. keep pulling and see who wins. */

export const name = 'russian-roulette';
export const names = ['roulette'];

const pull = (disabled = false) => new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId('roulette:pull')
    .setLabel('pull')
    .setStyle(ButtonStyle.Danger)
    .setDisabled(disabled),
);

export async function prefix(message) {
  const bullet = Math.floor(Math.random() * 6);
  let pulled = 0;

  const view = (note) => `${'▫'.repeat(6 - pulled)}${'▪'.repeat(pulled)} · ${note?.value ?? `**${6 - pulled}** chambers left`}`;

  const msg = await message.reply({ content: view(), components: [pull()] });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({ content: 'this one is not yours.', flags: MessageFlags.Ephemeral });
      return;
    }

    if (pulled === bullet) {
      await press.update({
        content: view({ value: `**bang.** ${message.author.username} is out after ${pulled + 1} pulls.` }),
        components: [pull(true)],
      });
      collector.stop('over');
      return;
    }

    pulled += 1;

    if (pulled === 6) {
      await press.update({
        content: view({ value: '**survived.** six clicks, no bullet.' }),
        components: [pull(true)],
      });
      collector.stop('over');
      return;
    }

    await press.update({ content: view(), components: [pull()] });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ content: 'russian-roulette — closed.', components: [pull(true)] }).catch(() => {});
  });
}
