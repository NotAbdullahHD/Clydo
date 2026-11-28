import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } from 'discord.js';
import { get, save } from '../../lib/family.js';
import { no, say } from '../../lib/line.js';
import { palette, panel } from '../../lib/theme.js';

/** `,marry` — the standalone proposal flow. */

export const name = 'marry';

export async function prefix(message) {
  const target = message.mentions.users.first();
  const author = message.author;

  if (!target) return message.reply(no('mention someone to marry.'));
  if (target.id === author.id) return message.reply(no('you cannot marry yourself.'));
  if (target.bot) return message.reply(no('bots are not marrying age.'));

  const authorData = await get(author.id);
  const targetData = await get(target.id);

  if (authorData.partnerId) return message.reply(no('you are already married.'));
  if (targetData.partnerId) return message.reply(no(`${target.username} is already married.`));

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('accept').setLabel('accept').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('deny').setLabel('decline').setStyle(ButtonStyle.Danger),
  );

  const msg = await message.reply({
    content: `${target}`,
    embeds: [panel({
      title: 'proposal',
      description: `**${author.username}**  ·  wants to marry you\n\n${target}, do you accept?`,
      accent: palette.panel,
    })],
    components: [row],
  });

  const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== target.id) {
      await press.reply(say('this proposal is not yours.'));
      return;
    }

    if (press.customId === 'deny') {
      await press.update(no('proposal declined.'));
      collector.stop();
      return;
    }

    // only partnerId changes — children and parents stay as they were.
    authorData.partnerId = target.id;
    targetData.partnerId = author.id;
    await save(authorData);
    await save(targetData);

    await press.update({
      content: '',
      embeds: [panel({
        title: 'married',
        description: `**${author.username}**  ·  **${target.username}**`,
        accent: palette.good,
      })],
      components: [],
    });

    collector.stop();
  });

  collector.on('end', (_collected, reason) => {
    if (reason === 'time') msg.edit({ content: 'proposal timed out.', components: [] }).catch(() => {});
  });
}
