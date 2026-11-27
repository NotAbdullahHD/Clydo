import { block, entry, panel, section } from './theme.js';

/**
 * the rating commands.
 *
 * every one of them is the same joke — a number pulled out of thin air — so they
 * share one deterministic hash: the same person always lands on the same score,
 * and mentioning them from a different account changes nothing. re-rolling on
 * each call would turn a running joke into noise.
 */

const hash = (text) => {
  let value = 2166136261;

  for (const char of text) {
    value ^= char.codePointAt(0);
    value = Math.imul(value, 16777619);
  }

  return Math.abs(value);
};

const percent = (...parts) => hash(parts.join(':')) % 101;

const specs = Object.freeze({
  howgay: {
    label: 'how gay',
    bands: [[95, 'off the charts.'], [75, 'very.'], [50, 'somewhere in the middle.'], [25, 'a little.'], [0, 'not really.']],
  },
  howlesbian: {
    label: 'how lesbian',
    bands: [[95, 'fully committed.'], [75, 'very.'], [50, 'it depends on the day.'], [25, 'a little.'], [0, 'not really.']],
  },
  simprate: {
    label: 'simp level',
    bands: [[95, 'down catastrophic.'], [75, 'this one types first.'], [50, 'a healthy amount.'], [25, 'mostly composed.'], [0, 'immune.']],
  },
  toxic: {
    label: 'toxicity',
    bands: [[95, 'do not queue with them.'], [75, 'spicy.'], [50, 'average internet citizen.'], [25, 'mostly harmless.'], [0, 'suspiciously calm.']],
  },
  howhot: {
    label: 'how hot',
    bands: [[95, 'unreal.'], [75, 'very.'], [50, 'objectively fine.'], [25, 'there is a fan.'], [0, 'the heater is broken.']],
  },
  iq: {
    label: 'iq',
    max: 160,
    suffix: '',
    bands: [[120, 'genuinely sharp.'], [100, 'above average.'], [85, 'right about average.'], [70, 'slow today.'], [0, 'the lights are on.']],
  },
  dumb: {
    label: 'dumbness',
    bands: [[95, 'a bold strategy.'], [75, 'committed to it.'], [50, 'average.'], [25, 'occasionally.'], [0, 'sharp as a tack.']],
  },
  intelligence: {
    label: 'intelligence',
    bands: [[95, 'scary.'], [75, 'quick.'], [50, 'solid.'], [25, 'selective.'], [0, 'not the metric.']],
  },
  genius: {
    label: 'genius',
    bands: [[95, 'certified.'], [75, 'close.'], [50, 'halfway there.'], [25, 'a spark.'], [0, 'not today.']],
  },
  brainrate: {
    label: 'brain usage',
    bands: [[95, 'every cell working.'], [75, 'most of them.'], [50, 'a few.'], [25, 'two.'], [0, 'idle.']],
  },
});

/** the keys `,help` can look up, and the only names this module answers to. */
export const keys = Object.keys(specs);

/** one rating card for the mentioned user, or the caller when nobody is named. */
export async function rating(message, key) {
  const spec = specs[key];
  if (!spec) return;

  const target = message.mentions.users.first() ?? message.author;
  const raw = percent(key, target.id);
  const value = Math.round((raw / 100) * (spec.max ?? 100));
  const verdict = spec.bands.find(([floor]) => raw >= floor)?.[1] ?? '';

  await message.reply({
    embeds: [
      panel({
        title: key,
        description: block(
          section({ heading: spec.label, rows: [[target.username, `**${value}${spec.suffix ?? '%'}**`]] }),
          verdict ? entry('verdict', verdict) : null,
        ),
      }),
    ],
    allowedMentions: { parse: [] },
  });
}
