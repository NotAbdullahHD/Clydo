import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { block, entry, panel, row } from '../../lib/theme.js';

/** `,2048` — four arrows, one grid, the same game you lose on the tram. */

export const name = '2048';

const size = 4;
const tiles = { 0: '·', 2: '2', 4: '4', 8: '8', 16: '16', 32: '32', 64: '64', 128: '128', 256: '256', 512: '512', 1024: '1k', 2048: '2k' };

const blank = () => Array.from({ length: size }, () => Array(size).fill(0));

function place(board) {
  const free = [];

  board.forEach((line, y) => line.forEach((cell, x) => { if (!cell) free.push([y, x]); }));
  if (!free.length) return board;

  const [y, x] = free[Math.floor(Math.random() * free.length)];
  board[y][x] = Math.random() < 0.9 ? 2 : 4;

  return board;
}

const compress = (line) => {
  const kept = line.filter(Boolean);

  for (let index = 0; index < kept.length - 1; index += 1) {
    if (kept[index] !== kept[index + 1]) continue;

    kept[index] *= 2;
    kept.splice(index + 1, 1);
  }

  while (kept.length < size) kept.push(0);

  return kept;
};

function slide(board, direction) {
  const next = blank();

  for (let index = 0; index < size; index += 1) {
    const line = direction === 'left' || direction === 'right'
      ? board[index].slice()
      : board.map((rowOf) => rowOf[index]);

    if (direction === 'right' || direction === 'down') line.reverse();

    const merged = compress(line);
    if (direction === 'right' || direction === 'down') merged.reverse();

    for (let cell = 0; cell < size; cell += 1) {
      if (direction === 'left' || direction === 'right') next[index][cell] = merged[cell];
      else next[cell][index] = merged[cell];
    }
  }

  return next;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const arrows = (disabled = false) => new ActionRowBuilder().addComponents(
  ['up', 'left', 'down', 'right'].map((direction) => new ButtonBuilder()
    .setCustomId(`2048:${direction}`)
    .setLabel({ up: '↑', left: '←', down: '↓', right: '→' }[direction])
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(disabled)),
);

const render = (board) => board.map((line) => line.map((cell) => tiles[cell] ?? String(cell)).map((cell) => cell.padStart(4, ' ')).join(' ')).join('\n');

export async function prefix(message) {
  let board = place(place(blank()));
  let score = 0;

  const view = (note) => panel({
    title: '2048',
    description: block(`\`\`\`\n${render(board)}\n\`\`\``, entry(note?.label ?? 'score', note?.value ?? String(score))),
  });

  const msg = await message.reply({ embeds: [view()], components: [arrows()] });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 300_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({ content: 'start your own with `,2048`.', ephemeral: true });
      return;
    }

    const moved = slide(board, press.customId.split(':')[1]);

    if (same(moved, board)) {
      await press.deferUpdate();
      return;
    }

    score += moved.flat().reduce((sum, cell) => sum + cell, 0) - board.flat().reduce((sum, cell) => sum + cell, 0);
    board = place(moved);

    const stuck = ['up', 'down', 'left', 'right'].every((direction) => same(slide(board, direction), board));
    const won = board.flat().includes(2048);

    if (stuck) {
      await press.update({ embeds: [view({ label: 'result', value: `**no moves left — score ${score}.**` })], components: [arrows(true)] });
      collector.stop('over');
      return;
    }

    await press.update({
      embeds: [view(won ? { label: 'result', value: `**2048 reached — score ${score}.**` } : undefined)],
      components: [arrows()],
    });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ components: [arrows(true)] }).catch(() => {});
  });
}
