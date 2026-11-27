import { block, entry, panel, row } from '../../lib/theme.js';
import { eightball, pick } from '../../lib/replies.js';

/** `,8ball <question>` — one of the classic answers, lower-case like the rest. */

export const name = '8ball';
export const names = ['eightball'];

export async function prefix(message, args) {
  const question = args.join(' ').trim();
  if (!question) {
    await message.reply({
      embeds: [panel({ title: '8ball', description: block(row('usage', '`,8ball will i win`'), row('note', 'ask a real question.')) })],
      allowedMentions: { parse: [] },
    });
    return;
  }

  const answer = pick(eightball, '8ball');

  await message.reply({
    embeds: [
      panel({
        title: '8ball',
        description: block(
          row('question', question.slice(0, 300)),
          entry('answer', `**${answer}**`),
        ),
      }),
    ],
    allowedMentions: { parse: [] },
  });
}
