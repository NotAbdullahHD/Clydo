import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags } from 'discord.js';
import { say } from '../../lib/line.js';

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
    await message.reply(say('usage: `,connectfour @user` — you are red, they are yellow.'));
    return;
  }

  const board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(null));
  const players = { a: message.author, b: rival };
  let turn = 'a';

  const view = (note) => [
    boardText(board),
    `red: **${message.author.username}** · yellow: **${rival.username}** · ${note?.value ?? `turn: **${players[turn].username}**`}`,
  ].join('\n');

  const msg = await message.reply({ content: view(), components: [columns(board)], allowedMentions: { parse: [] } });
  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 180_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== players[turn].id) {
      await press.reply({ content: `it is ${players[turn].username}'s turn.`, flags: MessageFlags.Ephemeral });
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
        content: view({ value: `**${players[turn].username} wins.**` }),
        components: [columns(board, true)],
      });
      collector.stop('over');
      return;
    }

    if (board[0].every(Boolean)) {
      await press.update({ content: view({ value: '**draw.**' }), components: [columns(board, true)] });
      collector.stop('over');
      return;
    }

    turn = turn === 'a' ? 'b' : 'a';
    await press.update({ content: view(), components: [columns(board)] });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ content: 'connectfour — round closed.', components: [columns(board, true)] }).catch(() => {});
  });
}
