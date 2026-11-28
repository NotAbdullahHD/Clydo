import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { get, save } from '../../lib/family.js';
import { no, say } from '../../lib/line.js';
import { palette, panel } from '../../lib/theme.js';

/** `,adopt` — the standalone version, which requires being married first. */

export const name = 'adopt';

export async function prefix(message) {
  const target = message.mentions.users.first();

  if (!target) return message.reply(no('mention someone to adopt.'));
  if (target.id === message.author.id) return message.reply(no('you cannot adopt yourself.'));

  const authorData = await get(message.author.id);
  if (!authorData.partnerId) return message.reply(no('you have to be married to adopt.'));
  if (authorData.children.includes(target.id)) return message.reply(no('they are already your child.'));

  const childData = await get(target.id);
  if (childData.parent) return message.reply(no('they already have a parent.'));

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('accept').setLabel('join').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('deny').setLabel('no thanks').setStyle(ButtonStyle.Danger),
  );

  const msg = await message.channel.send({
    content: `${target}`,
    embeds: [panel({
      title: 'adoption',
      description: `**${message.author.username}**  ·  wants to adopt you\n\n${target}, do you accept?`,
      accent: palette.panel,
    })],
    components: [row],
  });

  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 30_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== target.id) {
      await press.reply(say('this adoption is not yours.'));
      return;
    }

    if (press.customId === 'accept') {
      authorData.children.push(target.id);
      childData.parent = message.author.id;
      await save(authorData);
      await save(childData);

      const partnerData = await get(authorData.partnerId);

      if (partnerData && !partnerData.children.includes(target.id)) {
        partnerData.children.push(target.id);
        await save(partnerData);
      }

      await press.update({
        content: '',
        embeds: [panel({
          title: 'adopted',
          description: `**${target.username}** joined the family.`,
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
}
