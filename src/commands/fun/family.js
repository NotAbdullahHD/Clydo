import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { get, save } from '../../lib/family.js';
import { no, ok, say } from '../../lib/line.js';
import { panel, palette } from '../../lib/theme.js';

/**
 * `,family` — marry, divorce, adopt, tree and disown in one command.
 *
 * the buttons are still buttons, but everything a person reads is a receipt: a
 * tick or a cross and one sentence. only the proposal and the tree get a card,
 * because those are the two times there is more than one thing to say.
 */

export const name = 'family';

const buttons = (accept, decline) => new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId('accept').setLabel(accept).setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId('deny').setLabel(decline).setStyle(ButtonStyle.Danger),
);

/** a proposal is a card: who is asking, and what happens if you say yes. */
const ask = (title, note, who, target) => ({
  content: `${target}`,
  embeds: [panel({
    title,
    description: `**${who.username}**  ·  ${note}\n${target}, do you accept?`,
    accent: palette.panel,
  })],
});

export async function prefix(message, args) {
  const sub = args[0]?.toLowerCase();
  const target = message.mentions.users.first();
  const authorId = message.author.id;

  /* ── marry ───────────────────────────────────────────── */

  if (sub === 'marry') {
    if (!target) return message.reply(no('mention someone to marry.'));
    if (target.id === authorId) return message.reply(no('you cannot marry yourself.'));
    if (target.bot) return message.reply(no('bots are not marrying age.'));

    const authorData = await get(authorId);
    const targetData = await get(target.id);

    if (authorData.partnerId) return message.reply(no('you are already married.'));
    if (targetData.partnerId) return message.reply(no('they are already married.'));

    const msg = await message.channel.send({
      ...ask('proposal', 'wants to marry you', message.author, target),
      components: [buttons('accept', 'decline')],
    });

    const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 30_000 });

    collector.on('collect', async (press) => {
      if (press.user.id !== target.id) {
        await press.reply(say('this proposal is not yours.'));
        return;
      }

      if (press.customId === 'accept') {
        authorData.partnerId = target.id;
        targetData.partnerId = authorId;
        await save(authorData);
        await save(targetData);

        await press.update({
          content: '',
          embeds: [panel({
            title: 'married',
            description: `**${message.author.username}**  ·  **${target.username}**`,
            accent: palette.good,
          })],
          components: [],
        });
      } else {
        await press.update(no(`**${target.username}** declined.`));
      }
    });

    collector.on('end', (_collected, reason) => {
      if (reason === 'time') msg.edit({ components: [] }).catch(() => {});
    });

    return;
  }

  /* ── divorce ─────────────────────────────────────────── */

  if (sub === 'divorce') {
    const authorData = await get(authorId);
    if (!authorData.partnerId) return message.reply(no('you are not married.'));

    const partnerId = authorData.partnerId;
    const partnerData = await get(partnerId);

    authorData.partnerId = null;
    partnerData.partnerId = null;
    await save(authorData);
    await save(partnerData);

    await message.reply(ok(message, `divorced <@${partnerId}>.`));
    return;
  }

  /* ── adopt ───────────────────────────────────────────── */

  if (sub === 'adopt') {
    if (!target) return message.reply(no('mention someone to adopt.'));
    if (target.id === authorId) return message.reply(no('you cannot adopt yourself.'));

    const authorData = await get(authorId);
    if (authorData.children.includes(target.id)) return message.reply(no('they are already your child.'));

    const childData = await get(target.id);
    if (childData.parent) return message.reply(no('they already have a parent.'));

    const msg = await message.channel.send({
      ...ask('adoption', 'wants to adopt you', message.author, target),
      components: [buttons('join', 'no thanks')],
    });

    const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 30_000 });

    collector.on('collect', async (press) => {
      if (press.user.id !== target.id) {
        await press.reply(say('this adoption is not yours.'));
        return;
      }

      if (press.customId === 'accept') {
        authorData.children.push(target.id);
        childData.parent = authorId;
        await save(authorData);
        await save(childData);

        if (authorData.partnerId) {
          const partnerData = await get(authorData.partnerId);
          if (!partnerData.children.includes(target.id)) {
            partnerData.children.push(target.id);
            await save(partnerData);
          }
        }

        await press.update(ok(message, `**${target.username}** joined the family.`));
      } else {
        await press.update(no(`**${target.username}** declined.`));
      }
    });

    collector.on('end', (_collected, reason) => {
      if (reason === 'time') msg.edit({ components: [] }).catch(() => {});
    });

    return;
  }

  /* ── tree / stats ────────────────────────────────────── */

  if (sub === 'tree' || sub === 'stats') {
    const user = target ?? message.author;
    const data = await get(user.id);

    await message.reply({
      embeds: [panel({
        title: 'family tree',
        description: [
          `-# ${user.username}`,
          '',
          `partner  ·  ${data.partnerId ? `<@${data.partnerId}>` : 'none'}`,
          `parent  ·  ${data.parent ? `<@${data.parent}>` : 'none'}`,
          `children  ·  ${data.children.length ? data.children.map((id) => `<@${id}>`).join(', ') : 'none'}`,
        ].join('\n'),
      })],
    });

    return;
  }

  /* ── disown ──────────────────────────────────────────── */

  if (sub === 'disown') {
    if (!target) return message.reply(no('mention a child to disown.'));

    const authorData = await get(authorId);
    if (!authorData.children.includes(target.id)) return message.reply(no('they are not your child.'));

    authorData.children = authorData.children.filter((child) => child !== target.id);
    await save(authorData);

    if (authorData.partnerId) {
      const partnerData = await get(authorData.partnerId);
      partnerData.children = partnerData.children.filter((child) => child !== target.id);
      await save(partnerData);
    }

    const childData = await get(target.id);
    childData.parent = null;
    await save(childData);

    await message.reply(ok(message, `**${target.username}** is no longer family.`));
    return;
  }

  await message.reply({
    embeds: [panel({
      title: 'family',
      description: [
        '`family marry @user`  ·  propose',
        '`family divorce`  ·  end the marriage',
        '`family adopt @user`  ·  adopt',
        '`family tree`  ·  look at it',
        '`family disown @user`  ·  remove a child',
      ].join('\n'),
    })],
  });
}
