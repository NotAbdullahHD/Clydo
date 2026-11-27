import { block, entry, panel, row } from '../../lib/theme.js';
import { isWord, words } from '../../lib/words.js';

/**
 * `,wordle` — six guesses, five letters.
 *
 * guesses are typed in the channel instead of pressed, because a keyboard of
 * twenty-six rows is worse than a message. green is the right letter in the run
 * place, yellow the right letter in the wrong one.
 */

export const name = 'wordle';

const green = '🟩';
const yellow = '🟨';
const grey = '⬛';

function score(guess, answer) {
  const marks = Array(5).fill(grey);
  const left = answer.split('');

  for (let index = 0; index < 5; index += 1) {
    if (guess[index] === answer[index]) {
      marks[index] = green;
      left[index] = null;
    }
  }

  for (let index = 0; index < 5; index += 1) {
    if (marks[index] === green) continue;

    const found = left.indexOf(guess[index]);
    if (found === -1) continue;

    marks[index] = yellow;
    left[found] = null;
  }

  return marks.join('');
}

export async function prefix(message) {
  const answer = words[Math.floor(Math.random() * words.length)];
  const rows = [];
  let tries = 0;
  let over = false;

  const view = (note) => panel({
    title: 'wordle',
    description: block(
      rows.length ? rows.join('\n') : row('grid', 'empty so far.'),
      entry(note?.label ?? 'guesses left', note?.value ?? `${6 - tries}`),
    ),
  });

  const game = await message.reply({ embeds: [view()] });

  const guesses = message.channel.createMessageCollector({
    filter: (candidate) => !candidate.author.bot && candidate.content.trim().length === 5,
    time: 300_000,
  });

  guesses.on('collect', async (candidate) => {
    if (over) return;

    const guess = candidate.content.trim().toLowerCase();

    if (!isWord(guess)) {
      await candidate.react('❔').catch(() => {});
      return;
    }

    tries += 1;
    rows.push(`${score(guess, answer)}  \`${guess}\``);

    if (guess === answer) {
      over = true;
      guesses.stop('won');
      await game.edit({ embeds: [view({ label: 'result', value: `**${candidate.author.username} got it in ${tries}.**` })] });
      return;
    }

    if (tries >= 6) {
      over = true;
      guesses.stop('lost');
      await game.edit({ embeds: [view({ label: 'result', value: `**out of guesses — it was \`${answer}\`.**` })] });
      return;
    }

    await game.edit({ embeds: [view()] });
  });

  guesses.on('end', async (_collected, reason) => {
    if (reason === 'won' || reason === 'lost') return;
    await game.edit({ embeds: [view({ label: 'result', value: `**time up — it was \`${answer}\`.**` })] }).catch(() => {});
  });
}
