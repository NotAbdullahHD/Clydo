import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { block, entry, panel, row } from '../../lib/theme.js';

/** `,connectfour [@user]` — seven columns, six rows, gravity. */

export const name = 'connectfour';
export const names = ['c4'];

const WIDTH = 7;
const HEIGHT = 6;
const empty = '⬛';
const discs = { a: '🔴', b: '🟡' };

const boardText = (board) => board.map((line) => line.map((cell) => (cell ? discs[cell] : empty)).join('')).join('\n');

function drop(board, column, disc) {
  for (let rowIndex = HEIGHT - 1; rowIndex >= 0; rowIndex -= 1) {
    if (!board[rowIndex][column]) {
      board[rowIndex][column] = disc;
      return rowIndex;
    }
  }

  return -1;
}

function wins(board, rowIndex, column) {
  const disc = board[rowIndex][column];
  if (!disc) return false;

  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

  return directions.some(([dy, dx]) => {
    let count = 1;

    for (const sign of [1, -1]) {
      let y = rowIndex + dy * sign;
      let x = column + dx * sign;

      while (y >= 0 && y < HEIGHT && x >= 0 && x < WIDTH && board[y][x] === disc) {
        count += 1;
        y += dy * sign;
        x += dx * sign;
      }
    }

    return count >= 4;
  });
}

const columns = (board, disabled = false) => new ActionRowBuilder().addComponents(
  Array.from({ length: WIDTH }, (_, column) => new ButtonBuilder()
    .setCustomId(`c4:${column}`)
    .setLabel(String(column + 1))
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(disabled || Boolean(board[0][column]))),
);

export async function prefix(message) {
  const rival = message.mentions.users.first();

  if (!rival || rival.id === message.author.id || rival.bot) {
    await message.reply({
      embeds: [panel({ title: 'connectfour', description: block(row('usage', '`,connectfour @user`'), entry('discs', 'you are red, they are yellow.')) })],
      allowedMentions: { parse: [] },
    });
    return;
  }

  const board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(null));
  const players = { a: message.author, b: rival };
  let turn = 'a';

  const view = (note) => panel({
    title: 'connectfour',
    description: block(
      boardText(board),
      row('red', message.author.username),
      row('yellow', rival.username),
      entry(note?.label ?? 'turn', note?.value ?? `${players[turn].username} (${turn === 'a' ? 'red' : 'yellow'})`),
    ),
  });

  const msg = await message.reply({ embeds: [view()], components: [columns(board)], allowedMentions: { parse: [] } });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 180_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== players[turn].id) {
      await press.reply({ content: `it is ${players[turn].username}'s turn.`, ephemeral: true });
      return;
    }

    const column = Number(press.customId.split(':')[1]);
    const rowIndex = drop(board, column, turn);

    if (rowIndex < 0) {
      await press.deferUpdate();
      return;
    }

    if (wins(board, rowIndex, column)) {
      await press.update({
        embeds: [view({ label: 'result', value: `**${players[turn].username} wins.**` })],
        components: [columns(board, true)],
      });
      collector.stop('over');
      return;
    }

    if (board[0].every(Boolean)) {
      await press.update({ embeds: [view({ label: 'result', value: '**draw.**' })], components: [columns(board, true)] });
      collector.stop('over');
      return;
    }

    turn = turn === 'a' ? 'b' : 'a';
    await press.update({ embeds: [view()], components: [columns(board)] });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ components: [columns(board, true)] }).catch(() => {});
  });
}
