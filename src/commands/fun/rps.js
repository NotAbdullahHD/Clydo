import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { block, entry, panel, row } from '../../lib/theme.js';

/** `,rps` — three buttons, one round, no stakes. */

export const name = 'rps';

const moves = ['rock', 'paper', 'scissors'];
const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

function buttons(disabled = false) {
  return new ActionRowBuilder().addComponents(
    ...moves.map((move) => new ButtonBuilder()
      .setCustomId(`rps:${move}`)
      .setLabel(move)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(disabled)),
  );
}

export async function prefix(message) {
  const msg = await message.reply({
    embeds: [panel({ title: 'rps', description: block(row('pick', 'rock, paper or scissors.'), entry('time', 'twenty seconds.')) })],
    components: [buttons()],
  });

  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 20_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({ content: 'start your own with `,rps`.', ephemeral: true });
      return;
    }

    const mine = press.customId.split(':')[1];
    const theirs = moves[Math.floor(Math.random() * moves.length)];

    const verdict = mine === theirs
      ? 'a draw.'
      : beats[mine] === theirs ? 'you win.' : 'i win.';

    await press.update({
      embeds: [
        panel({
          title: 'rps',
          description: block(
            row(message.author.username, mine),
            row('slink', theirs),
            entry('result', `**${verdict}**`),
          ),
        }),
      ],
      components: [buttons(true)],
    });

    collector.stop('played');
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'played') return;
    msg.edit({ components: [buttons(true)] }).catch(() => {});
  });
}
