import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags } from 'discord.js';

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
    content: 'pick one — twenty seconds.',
    components: [buttons()],
  });

  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 20_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({ content: 'start your own with `,rps`.', flags: MessageFlags.Ephemeral });
      return;
    }

    const mine = press.customId.split(':')[1];
    const theirs = moves[Math.floor(Math.random() * moves.length)];

    const verdict = mine === theirs
      ? 'a draw.'
      : beats[mine] === theirs ? 'you win.' : 'i win.';

    await press.update({
      content: `**${message.author.username}**: ${mine} · **slink**: ${theirs} · ${verdict}`,
      components: [buttons(true)],
    });

    collector.stop('played');
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'played') return;
    msg.edit({ content: 'rps — no pick, no round.', components: [buttons(true)] }).catch(() => {});
  });
}
