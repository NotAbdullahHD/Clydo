import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { block, entry, panel, row } from '../../lib/theme.js';

/**
 * `,lights-out` — turn every light off.
 *
 * pressing a cell flips it and its four neighbours, so the puzzle is never as
 * simple as it looks. the grid starts from a handful of random presses, which
 * guarantees the board can be solved.
 */

export const name = 'lights-out';
export const names = ['lightsout'];

const size = 5;

function fresh() {
  const grid = Array.from({ length: size }, () => Array(size).fill(true));

  for (let press = 0; press < 7; press += 1) {
    flip(grid, Math.floor(Math.random() * size), Math.floor(Math.random() * size));
  }

  return grid;
}

function flip(grid, y, x) {
  for (const [dy, dx] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const rowIndex = y + dy;
    const column = x + dx;
    if (rowIndex < 0 || rowIndex >= size || column < 0 || column >= size) continue;

    grid[rowIndex][column] = !grid[rowIndex][column];
  }
}

const done = (grid) => grid.every((line) => line.every((cell) => !cell));

const rows = (grid, disabled = false) => grid.map((line, y) => new ActionRowBuilder().addComponents(
  line.map((cell, x) => new ButtonBuilder()
    .setCustomId(`lo:${y}:${x}`)
    .setLabel(cell ? '●' : '·')
    .setStyle(cell ? ButtonStyle.Primary : ButtonStyle.Secondary)
    .setDisabled(disabled)),
));

export async function prefix(message) {
  const grid = fresh();
  let moves = 0;

  const view = (note) => panel({
    title: 'lights-out',
    description: block(
      row('goal', 'press the ● cells until everything is off.'),
      entry(note?.label ?? 'moves', note?.value ?? String(moves)),
    ),
  });

  const msg = await message.reply({ embeds: [view()], components: rows(grid) });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 300_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({ content: 'start your own with `,lights-out`.', ephemeral: true });
      return;
    }

    const [, y, x] = press.customId.split(':').map(Number);
    flip(grid, y, x);
    moves += 1;

    if (done(grid)) {
      await press.update({ embeds: [view({ label: 'result', value: `**cleared in ${moves} moves.**` })], components: rows(grid, true) });
      collector.stop('over');
      return;
    }

    await press.update({ embeds: [view()], components: rows(grid) });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ components: rows(grid, true) }).catch(() => {});
  });
}
