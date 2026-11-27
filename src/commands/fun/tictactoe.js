import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { block, entry, panel, row } from '../../lib/theme.js';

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
    await message.reply({
      embeds: [panel({ title: 'tictactoe', description: block(row('usage', '`,tictactoe @user`'), entry('teams', 'you are x, they are o.')) })],
      allowedMentions: { parse: [] },
    });
    return;
  }

  const board = Array(9).fill(null);
  const players = { x: message.author, o: rival };
  let turn = 'x';

  const view = (note) => panel({
    title: 'tictactoe',
    description: block(
      row('x', message.author.username),
      row('o', rival.username),
      entry(note?.label ?? 'turn', note?.value ?? `${players[turn].username} (${turn})`),
    ),
  });

  const msg = await message.reply({
    embeds: [view()],
    components: rows(board),
    allowedMentions: { parse: [] },
  });

  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 120_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== players[turn].id) {
      await press.reply({ content: `it is ${players[turn].username}'s turn.`, ephemeral: true });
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
        embeds: [view({ label: 'result', value: name ? `**${name} wins.**` : '**draw.**' })],
        components: rows(board, true),
      });
      collector.stop('over');
      return;
    }

    turn = turn === 'x' ? 'o' : 'x';
    await press.update({ embeds: [view()], components: rows(board) });
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'over') return;
    msg.edit({ components: rows(board, true) }).catch(() => {});
  });
}
