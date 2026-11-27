import { say } from './line.js';

/**
 * the rating commands.
 *
 * every one of them is the same joke — a number pulled out of thin air — so they
 * share one deterministic hash: the same person always lands on the same score,
 * and asking twice does not re-roll it.
 *
 * the answer is one line of chat, not a card. "ali, your iq is 112" needs an
 * embed the way a shopping list needs a letterhead.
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
  howgay: { line: (name, value) => `${name}, you are **${value}%** gay.` },
  howlesbian: { line: (name, value) => `${name}, you are **${value}%** lesbian.` },
  simprate: { line: (name, value) => `${name}, your simp level is **${value}%**.` },
  toxic: { line: (name, value) => `${name}, your toxicity is **${value}%**.` },
  howhot: { line: (name, value) => `${name}, you are **${value}%** hot.` },
  iq: { max: 160, line: (name, value) => `${name}, your iq is **${value}**.` },
  dumb: { line: (name, value) => `${name}, your dumbness is **${value}%**.` },
  intelligence: { line: (name, value) => `${name}, your intelligence is **${value}%**.` },
  genius: { line: (name, value) => `${name}, your genius is **${value}%**.` },
  brainrate: { line: (name, value) => `${name}, your brain usage is **${value}%**.` },
});

/** the keys `,help` can look up, and the only names this module answers to. */
export const keys = Object.keys(specs);

/** one line for the mentioned user, or the caller when nobody is named. */
export async function rating(message, key) {
  const spec = specs[key];
  if (!spec) return;

  const target = message.mentions.users.first() ?? message.author;
  const value = Math.round((percent(key, target.id) / 100) * (spec.max ?? 100));

  await message.reply(say(spec.line(target.username, value)));
}
