import { block, entry, panel, row } from '../../lib/theme.js';

/**
 * `,choose pizza | sushi` — picks one of the options.
 *
 * options split on commas or pipes, so a multi-word option survives; a plain
 * `,choose a b c` falls back to whitespace so the quick version still works.
 */

export const name = 'choose';
export const names = ['pick'];

function optionsOf(args) {
  const text = args.join(' ').trim();
  if (!text) return [];

  const explicit = text.split(/\s*[|,]\s*/).map((part) => part.trim()).filter(Boolean);
  if (explicit.length > 1) return explicit;

  return text.split(/\s+/).map((part) => part.trim()).filter(Boolean);
}

export async function prefix(message, args) {
  const options = optionsOf(args);

  if (options.length < 2) {
    await message.reply({
      embeds: [
        panel({
          title: 'choose',
          description: block(
            row('usage', '`,choose pizza | sushi | tacos`'),
            row('short', '`,choose pizza sushi`'),
            entry('note', 'two options or more.'),
          ),
        }),
      ],
      allowedMentions: { parse: [] },
    });
    return;
  }

  const picked = options[Math.floor(Math.random() * options.length)];

  await message.reply({
    embeds: [panel({ title: 'choose', description: entry('picked', `**${picked}**`) })],
    allowedMentions: { parse: [] },
  });
}
