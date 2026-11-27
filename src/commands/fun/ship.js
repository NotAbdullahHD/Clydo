import { AttachmentBuilder } from 'discord.js';
import { loadAvatar, render } from '../../lib/ship-card.js';
import { block, marks, panel } from '../../lib/theme.js';

/** `,ship <@user> [@user]` — a compatibility score for two people. */

// the number is a hash of the two ids in sorted order, so the same pair always
// lands on the same score and mentioning them the other way round changes
// nothing. a joke that rerolls every time is just noise.

export const name = 'ship';
export const names = ['shipp', 'shipping'];

const bands = [
  [95, 'these two are basically a perfect match.'],
  [80, 'there is something here.'],
  [60, 'worth a shot.'],
  [40, 'the odds are against it.'],
  [20, 'this one needs luck.'],
  [0, 'absolutely not.'],
];

const caption = (percent) => (percent >= 100
  ? 'the algorithm has nothing left to say about this.'
  : bands.find(([floor]) => percent >= floor)[1]);

const score = (first, second) => {
  if (first === second) return 100;

  let hash = 2166136261;

  for (const char of [first, second].sort().join(':')) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }

  return Math.abs(hash) % 101;
};

/** mentions first, then bare ids, so `,ship @a @b` and `,ship 123 456` both work. */
async function resolve(message, args) {
  const users = [...message.mentions.users.values()];

  for (const arg of args) {
    const id = arg.replace(/[<@!>]/g, '');

    if (!/^\d{17,20}$/.test(id) || users.some((user) => user.id === id)) continue;

    const user = await message.client.users.fetch(id).catch(() => null);
    if (user) users.push(user);
  }

  return users.slice(0, 2);
}

export async function prefix(message, args) {
  if (!message.guild) return;

  const found = await resolve(message, args);

  if (found.length === 0) {
    await message.reply({
      embeds: [
        panel({
          title: 'ship',
          description: block(
            `${marks.accent} who am i shipping?`,
            `${marks.accent} \`,ship @user\` pairs them with you — \`,ship @one @two\` pairs two people.`,
          ),
        }),
      ],
      allowedMentions: { parse: [] },
    });
    return;
  }

  const first = found[0] ?? message.author;
  const second = found[1] ?? message.author;
  const percent = score(first.id, second.id);

  const images = await Promise.all(
    [first, second].map((user) => loadAvatar(user.displayAvatarURL({ size: 256, extension: 'png' }))),
  );

  const png = await render({
    percent,
    caption: caption(percent),
    names: [first.username, second.username],
    images,
  });

  await message.reply({
    files: [new AttachmentBuilder(png, { name: `ship-${percent}.png` })],
    allowedMentions: { parse: [] },
  });
}
