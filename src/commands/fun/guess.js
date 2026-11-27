import { block, entry, panel, row } from '../../lib/theme.js';

/** `,guess` — a number between one and a hundred, seven tries. */

export const name = 'guess';

export async function prefix(message) {
  const answer = 1 + Math.floor(Math.random() * 100);
  let tries = 0;
  let over = false;

  const view = (note) => panel({
    title: 'guess',
    description: block(
      row('range', '1 – 100'),
      entry(note?.label ?? 'tries left', note?.value ?? `${7 - tries}`),
    ),
  });

  const game = await message.reply({ embeds: [view()] });

  const guesses = message.channel.createMessageCollector({
    filter: (candidate) => !candidate.author.bot && /^\d{1,3}$/.test(candidate.content.trim()),
    time: 180_000,
  });

  guesses.on('collect', async (candidate) => {
    if (over) return;

    const value = Number(candidate.content.trim());
    tries += 1;

    if (value === answer) {
      over = true;
      guesses.stop('won');
      await game.edit({ embeds: [view({ label: 'result', value: `**${candidate.author.username} got it in ${tries}.**` })] });
      return;
    }

    if (tries >= 7) {
      over = true;
      guesses.stop('lost');
      await game.edit({ embeds: [view({ label: 'result', value: `**out of tries — it was ${answer}.**` })] });
      return;
    }

    await candidate.react(value > answer ? '🔽' : '🔼').catch(() => {});
    await game.edit({ embeds: [view({ label: 'last guess', value: `${value} — too ${value > answer ? 'high' : 'low'}` })] });
  });

  guesses.on('end', async (_collected, reason) => {
    if (reason === 'won' || reason === 'lost') return;
    await game.edit({ embeds: [view({ label: 'result', value: `**time up — it was ${answer}.**` })] }).catch(() => {});
  });
}
