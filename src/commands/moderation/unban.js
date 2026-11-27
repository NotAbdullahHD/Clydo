import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { palette } from '../../lib/theme.js';

/** `,unban <userId> [reason]` — a banned user cannot be mentioned, so take the id. */

export const name = 'unban';

export async function prefix(message, args) {
  const err = (text) => message.reply({ embeds: [new EmbedBuilder().setColor(palette.bad).setDescription(text)] });

  if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
    return err(' You need **Ban Members** permission.');
  }

  const userId = args[0];
  if (!userId || !/^\d{17,20}$/.test(userId)) {
    return err(' Usage: `,unban <userId> [reason]`\nYou must use the user\'s **ID** (they\'re banned so can\'t be mentioned).');
  }

  const reason = args.slice(1).join(' ') || 'No reason provided';

  try {
    await message.guild.bans.remove(userId, reason);

    return message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(palette.good)
          .setDescription(`Unbanned user \`${userId}\`.\n**Reason:** ${reason}`),
      ],
    });
  } catch {
    return err(`Could not unban \`${userId}\`. They may not be banned, or the ID is wrong.`);
  }
}
