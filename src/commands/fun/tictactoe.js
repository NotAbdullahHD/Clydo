import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags } from 'discord.js';
import { say } from '../../lib/line.js';

/** `,tictactoe [@user]` — nine buttons, two players, the usual rules. */

export const name = 'tictactoe';
export const names = ['ttt'];

const lines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const winnerOf = (board) => lines.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c])?.[0];

function rows(board, disabled = false) {
  return [0, 3, 6].map((start) => new ActionRowBuilder().addComponents(
    [start, start + 1, start + 2].map((index) => new ButtonBuilder()
      .setCustomId(`ttt:${index}`)
      .setLabel(board[index] || '·')
      .setStyle(board[index] === 'x' ? ButtonStyle.Primary : board[index] === 'o' ? ButtonStyle.Danger : ButtonStyle.Secondary)
      .setDisabled(disabled || Boolean(board[index]))),
  ));
}

export async function prefix(message) {
  const rival = message.mentions.users.first();

  if (!rival || rival.id === message.author.id || rival.bot) {
    await message.reply(say('usage: `,tictactoe @user` — you are x, they are o.'));
    return;
  }

  const board = Array(9).fill(null);
  const players = { x: message.author, o: rival };
  let turn = 'x';

  const view = (note) => `x: **${message.author.username}** · o: **${rival.username}** · ${note?.value ?? `turn: **${players[turn].username}** (${turn})`}`;

  const msg = await message.reply({
    content: view(),
    components: rows(board),
    allowedMentions: { parse: [] },
  });

  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 120_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== players[turn].id) {
      await press.reply({ content: `it is ${players[turn].username}'s turn.`, flags: MessageFlags.Ephemeral });
      return;
    }

    const index = Number(press.customId.split(':')[1]);
    if (board[index]) {
      await press.deferUpdate();
      return;
    }

    board[index] = turn;

    const winning = winnerOf(board);
    const full = board.every(Boolean);

    if (winning !== undefined || full) {
      const name = winning !== undefined ? players[turn].username : null;
      await press.update({
        content: view({ value: name ? `**${name} wins.**` : '**draw.**' }),
        components: rows(board, true),
      });
      collector.stop('over');
      return;
    }

    turn = turn === 'x' ? 'o' : 'x';
    await press.update({ content: view(), components: rows(board) });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ content: view({ value: 'round closed.' }), components: rows(board, true) }).catch(() => {});
  });
}
