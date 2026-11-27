import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { block, entry, panel, row } from '../../lib/theme.js';

/**
 * `,number-slider` — the 3×3 sliding puzzle.
 *
 * tiles shuffle by *legal* moves only, so the puzzle is always solvable; half of
 * the naive shuffles are impossible and that is a terrible surprise.
 */

export const name = 'number-slider';
export const names = ['slider'];

const size = 3;

const solved = () => ['1', '2', '3', '4', '5', '6', '7', '8', ''];

const isSolved = (tiles) => tiles.every((tile, index) => tile === solved()[index]);

function neighbours(index) {
  const neighboursOf = [];
  const y = Math.floor(index / size);
  const x = index % size;

  if (y > 0) neighboursOf.push(index - size);
  if (y < size - 1) neighboursOf.push(index + size);
  if (x > 0) neighboursOf.push(index - 1);
  if (x < size - 1) neighboursOf.push(index + 1);

  return neighboursOf;
}

function shuffled() {
  const tiles = solved();

  for (let step = 0; step < 80; step += 1) {
    const blank = tiles.indexOf('');
    const options = neighbours(blank);
    const pick = options[Math.floor(Math.random() * options.length)];

    [tiles[blank], tiles[pick]] = [tiles[pick], tiles[blank]];
  }

  return isSolved(tiles) ? shuffled() : tiles;
}

const rows = (tiles, disabled = false) => [0, 3, 6].map((start) => new ActionRowBuilder().addComponents(
  [start, start + 1, start + 2].map((index) => new ButtonBuilder()
    .setCustomId(`slider:${index}`)
    .setLabel(tiles[index] || '·')
    .setStyle(tiles[index] ? ButtonStyle.Secondary : ButtonStyle.Primary)
    .setDisabled(disabled || !tiles[index])),
));

export async function prefix(message) {
  const tiles = shuffled();
  let moves = 0;

  const view = (note) => panel({
    title: 'number-slider',
    description: block(row('goal', 'order 1 – 8 around the empty space.'), entry(note?.label ?? 'moves', note?.value ?? String(moves))),
  });

  const msg = await message.reply({ embeds: [view()], components: rows(tiles) });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 300_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({ content: 'start your own with `,number-slider`.', ephemeral: true });
      return;
    }

    const index = Number(press.customId.split(':')[1]);
    const blank = tiles.indexOf('');

    if (!neighbours(blank).includes(index)) {
      await press.deferUpdate();
      return;
    }

    [tiles[index], tiles[blank]] = [tiles[blank], tiles[index]];
    moves += 1;

    if (isSolved(tiles)) {
      await press.update({ embeds: [view({ label: 'result', value: `**solved in ${moves} moves.**` })], components: rows(tiles, true) });
      collector.stop('over');
      return;
    }

    await press.update({ embeds: [view()], components: rows(tiles) });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ components: rows(tiles, true) }).catch(() => {});
  });
}
