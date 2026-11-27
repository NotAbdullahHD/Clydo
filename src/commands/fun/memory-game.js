import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { block, entry, panel, row } from '../../lib/theme.js';

/** `,memory-game` — sixteen cards, eight pairs, and your memory on the spot. */

export const name = 'memory-game';
export const names = ['memory'];

const faces = ['🍎', '🍌', '🍇', '🍒', '🍑', '🥝', '🍍', '🥥'];

const shuffle = (list) => {
  const copy = list.slice();

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }

  return copy;
};

const rows = (state, disabled = false) => [0, 4, 8, 12].map((start) => new ActionRowBuilder().addComponents(
  [start, start + 1, start + 2, start + 3].map((index) => {
    const revealed = state.open.includes(index) || state.matched.includes(index);

    return new ButtonBuilder()
      .setCustomId(`memory:${index}`)
      .setLabel(revealed ? state.cards[index] : '▢')
      .setStyle(state.matched.includes(index) ? ButtonStyle.Success : ButtonStyle.Secondary)
      .setDisabled(disabled || state.matched.includes(index));
  }),
));

export async function prefix(message) {
  const state = { cards: shuffle([...faces, ...faces]), open: [], matched: [] };
  let moves = 0;

  const view = (note) => panel({
    title: 'memory-game',
    description: block(row('goal', 'find all eight pairs.'), entry(note?.label ?? 'moves', note?.value ?? String(moves))),
  });

  const msg = await message.reply({ embeds: [view()], components: rows(state) });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 300_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({ content: 'start your own with `,memory-game`.', ephemeral: true });
      return;
    }

    const index = Number(press.customId.split(':')[1]);

    if (state.open.includes(index) || state.matched.includes(index)) {
      await press.deferUpdate();
      return;
    }

    state.open.push(index);

    if (state.open.length < 2) {
      await press.update({ embeds: [view()], components: rows(state) });
      return;
    }

    const [first, second] = state.open;
    const pair = state.cards[first] === state.cards[second];

    if (pair) {
      state.matched.push(first, second);
      state.open = [];
      moves += 1;

      if (state.matched.length === state.cards.length) {
        await press.update({ embeds: [view({ label: 'result', value: `**cleared in ${moves} moves.**` })], components: rows(state, true) });
        collector.stop('over');
        return;
      }

      await press.update({ embeds: [view({ label: 'last pair', value: `${state.cards[first]} matched.` })], components: rows(state) });
      return;
    }

    moves += 1;
    state.open = [];

    await press.update({ embeds: [view({ label: 'last pair', value: 'no match.' })], components: rows(state) });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ components: rows(state, true) }).catch(() => {});
  });
}
