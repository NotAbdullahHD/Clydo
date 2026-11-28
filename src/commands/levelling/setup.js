import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import { heading, payload, quiet, rule, shell, text } from '../../lib/card.js';
import { say } from '../../lib/line.js';
import * as store from '../../lib/levelling.js';
import { palette } from '../../lib/theme.js';

/**
 * `,levelling setup` — the panel.
 *
 * one card, four buttons, and every question asked in chat the way the reference
 * bot asks them: a numbered question, type the answer, the card behind it
 * redraws. nothing is written until the answer parses, so a typo changes nothing.
 */

export const name = 'levelling';
export const names = ['leveling'];

const custom = (action, guildId) => `lvl:${action}:${guildId}`;

const button = (customId, label, style = ButtonStyle.Secondary) => new ButtonBuilder()
  .setCustomId(customId)
  .setLabel(label)
  .setStyle(style);

const row = (buttons) => new ActionRowBuilder().addComponents(...buttons.filter(Boolean));

/* ── views ────────────────────────────────────────────────── */

function mainView(guild) {
  const settings = store.config(guild.id);
  const box = shell(palette.panel);

  heading(box, {
    title: 'levelling system management',
    note: guild.name,
    avatar: guild.iconURL({ size: 64 }),
  });

  box.addTextDisplayComponents(text('configure your levelling settings, custom level up announcement message, and rewards below.'));
  box.addTextDisplayComponents(quiet(`${settings.xpMin}–${settings.xpMax} xp a message  ·  ${settings.channelId ? `<#${settings.channelId}>` : 'announces where it happened'}  ·  ${settings.enabled ? 'on' : 'off'}`));
  box.addSeparatorComponents(rule());
  box.addActionRowComponents(row([
    button(custom('config', guild.id), 'levelling config'),
    button(custom('msg', guild.id), 'level up msg'),
    button(custom('roles', guild.id), 'levelling roles'),
    button(custom('save', guild.id), 'save', ButtonStyle.Success),
  ]));

  return payload(box);
}

function configView(guild) {
  const settings = store.config(guild.id);
  const box = shell(palette.panel);

  heading(box, { title: 'levelling config', note: guild.name });

  box.addTextDisplayComponents(text([
    `announcement channel  ·  ${settings.channelId ? `<#${settings.channelId}>` : 'the active channel'}`,
    `xp per message  ·  ${settings.xpMin}–${settings.xpMax}`,
    `cooldown  ·  ${Math.round(settings.cooldown / 1000)}s`,
    `status  ·  ${settings.enabled ? 'on' : 'off'}`,
  ].join('\n')));

  box.addSeparatorComponents(rule());
  box.addActionRowComponents(row([
    button(custom('channel', guild.id), 'announcement channel'),
    button(custom('xp', guild.id), 'xp per message'),
    button(custom('cooldown', guild.id), 'cooldown'),
    button(custom('back', guild.id), 'back'),
  ]));

  return payload(box);
}

function messageView(guild) {
  const settings = store.config(guild.id);
  const box = shell(palette.panel);

  heading(box, { title: 'level up message', note: guild.name });
  box.addTextDisplayComponents(text(settings.message));
  box.addTextDisplayComponents(quiet('placeholders: {user} {level} {server}'));

  box.addSeparatorComponents(rule());
  box.addActionRowComponents(row([
    button(custom('writemsg', guild.id), 'edit message', ButtonStyle.Primary),
    button(custom('back', guild.id), 'back'),
  ]));

  return payload(box);
}

function rolesView(guild) {
  const list = store.rewards(guild.id);
  const box = shell(palette.panel);

  heading(box, { title: 'levelling roles management', note: guild.name });
  box.addTextDisplayComponents(text(`**configured level rewards:** (${list.length}/${store.maxRewards})`));
  box.addTextDisplayComponents(list.length
    ? text(list.map((reward) => `level ${reward.level}  ·  <@&${reward.roleId}>`).join('\n'))
    : text('-# no level roles configured. press add level role below to add one.'));

  box.addSeparatorComponents(rule());
  box.addActionRowComponents(row([
    button(custom('addrole', guild.id), 'add level role', ButtonStyle.Primary),
    list.length ? button(custom('delrole', guild.id), 'remove level role') : null,
    button(custom('back', guild.id), 'save & back', ButtonStyle.Success),
  ]));

  return payload(box);
}

function savedView(guild, user) {
  const box = shell(palette.good);

  heading(box, { title: 'levelling', note: guild.name });
  box.addTextDisplayComponents(text('settings saved.'));
  box.addTextDisplayComponents(quiet(`saved by ${user.username}  ·  ,levelling setup to open it again`));

  return payload(box);
}

/* ── questions ────────────────────────────────────────────── */

/** ask in chat, wait for this person, return their message or null. */
async function ask(press, prompt, first = true) {
  const content = { content: prompt, flags: MessageFlags.Ephemeral };

  if (first) await press.reply(content);
  else await press.editReply(content);

  const collected = await press.channel.awaitMessages({
    filter: (candidate) => candidate.author.id === press.user.id,
    max: 1,
    time: 90_000,
  });

  return collected.first() ?? null;
}

const asChannel = (guild, input) => {
  const raw = String(input ?? '').trim();
  if (!raw || /^(none|off|here)$/i.test(raw)) return null;

  const id = raw.replace(/[<#>]/g, '');
  return guild.channels.cache.get(id)
    ?? guild.channels.cache.find((channel) => channel.name.toLowerCase() === id.toLowerCase())
    ?? undefined;
};

const asRole = (guild, input) => {
  const raw = String(input ?? '').trim();
  if (!raw) return null;

  const id = raw.replace(/[<@&>]/g, '');
  return guild.roles.cache.get(id)
    ?? guild.roles.cache.find((role) => role.name.toLowerCase() === raw.replace(/^@/, '').toLowerCase())
    ?? null;
};

/* ── the command ──────────────────────────────────────────── */

export async function prefix(message, args) {
  if (!message.guild) return;

  if ((args[0] ?? '').toLowerCase() !== 'setup') {
    await message.reply(say('usage: `,levelling setup` — settings, the level up message and the rewards in one panel.'));
    return;
  }

  const guild = message.guild;
  const sent = await message.reply(mainView(guild));
  const collector = sent.createMessageComponentCollector({ time: 10 * 60_000 });

  collector.on('collect', async (press) => {
    if (press.user.id !== message.author.id) {
      await press.reply({
        content: 'this panel is not yours — run `,levelling setup` to open your own.',
        flags: MessageFlags.Ephemeral,
      }).catch(() => {});
      return;
    }

    const action = press.customId.split(':')[1];

    try {
      switch (action) {
        case 'config':
          await press.update(configView(guild));
          break;

        case 'msg':
          await press.update(messageView(guild));
          break;

        case 'roles':
          await press.update(rolesView(guild));
          break;

        case 'back':
          await press.update(mainView(guild));
          break;

        case 'save':
          await press.update(savedView(guild, press.user));
          collector.stop('saved');
          break;

        case 'channel': {
          const answer = await ask(press, 'question 1/1: mention the channel (e.g. #general), give its id, or type none to send in the channel where the level up happened.');
          if (!answer) {
            await press.editReply('no answer — nothing changed.');
            return;
          }

          const channel = asChannel(guild, answer.content);
          if (channel === undefined) {
            await press.editReply('i cannot see that channel. nothing changed.');
            return;
          }

          store.save(guild.id, { channelId: channel?.id ?? null });
          await press.editReply(`announcement channel: ${channel ? `<#${channel.id}>` : 'the active channel'}`);
          await press.message.edit(configView(guild));
          break;
        }

        case 'xp': {
          const answer = await ask(press, 'question 1/1: how much xp is a message worth? a range like 15-25, or one number.');
          if (!answer) {
            await press.editReply('no answer — nothing changed.');
            return;
          }

          const numbers = (answer.content.match(/\d+/g) ?? []).map(Number);
          const min = numbers[0];
          const max = numbers[1] ?? min;

          if (!Number.isFinite(min) || min < 1 || max > 500 || max < min) {
            await press.editReply('that is not an xp range i can use (1–500, smallest first). nothing changed.');
            return;
          }

          store.save(guild.id, { xpMin: min, xpMax: max });
          await press.editReply(`xp per message: ${min}–${max}`);
          await press.message.edit(configView(guild));
          break;
        }

        case 'cooldown': {
          const answer = await ask(press, 'question 1/1: how many seconds between xp gains? (e.g. 60)');
          if (!answer) {
            await press.editReply('no answer — nothing changed.');
            return;
          }

          const seconds = Number.parseInt(answer.content, 10);
          if (!Number.isFinite(seconds) || seconds < 0 || seconds > 3600) {
            await press.editReply('that is not a cooldown i can use (0–3600 seconds). nothing changed.');
            return;
          }

          store.save(guild.id, { cooldown: seconds * 1000 });
          await press.editReply(`cooldown: ${seconds}s`);
          await press.message.edit(configView(guild));
          break;
        }

        case 'writemsg': {
          const answer = await ask(press, 'question 1/1: type the level up message. {user} mentions them, {level} is the new level, {server} is the server name.');
          if (!answer) {
            await press.editReply('no answer — nothing changed.');
            return;
          }

          const written = answer.content.trim().slice(0, 300);
          if (!written) {
            await press.editReply('an empty message would say nothing. nothing changed.');
            return;
          }

          store.save(guild.id, { message: written });
          await press.editReply('level up message saved.');
          await press.message.edit(messageView(guild));
          break;
        }

        case 'addrole': {
          if (store.rewards(guild.id).length >= store.maxRewards) {
            await press.reply({
              content: `the limit is ${store.maxRewards} rewards — remove one first.`,
              flags: MessageFlags.Ephemeral,
            });
            return;
          }

          const levelAnswer = await ask(press, 'question 1/2: please type the level number in chat (e.g. 5).');
          if (!levelAnswer) {
            await press.editReply('no answer — nothing changed.');
            return;
          }

          const level = Number.parseInt(levelAnswer.content, 10);
          if (!Number.isFinite(level) || level < 1 || level > 500) {
            await press.editReply('that is not a level i can use (1–500). nothing changed.');
            return;
          }

          const roleAnswer = await ask(press, 'question 2/2: please mention the role, give its id, or type its name in chat (e.g. @vip, 1234567890, or vip).', false);
          if (!roleAnswer) {
            await press.editReply('no answer — nothing changed.');
            return;
          }

          const role = asRole(guild, roleAnswer.content);
          if (!role) {
            await press.editReply('i cannot find that role. nothing changed.');
            return;
          }

          if (role.managed || role.id === guild.id) {
            await press.editReply('that role cannot be handed out by a bot. nothing changed.');
            return;
          }

          store.setReward(guild.id, level, role.id);
          await press.editReply(`level ${level}  ·  <@&${role.id}>`);
          await press.message.edit(rolesView(guild));
          break;
        }

        case 'delrole': {
          const list = store.rewards(guild.id);
          if (!list.length) {
            await press.reply({ content: 'there is nothing to remove.', flags: MessageFlags.Ephemeral });
            return;
          }

          const answer = await ask(press, `which level should i remove? (${list.map((reward) => reward.level).join(', ')})`);
          if (!answer) {
            await press.editReply('no answer — nothing changed.');
            return;
          }

          const level = Number.parseInt(answer.content, 10);
          if (!list.some((reward) => reward.level === level)) {
            await press.editReply('that level has no reward. nothing changed.');
            return;
          }

          store.dropReward(guild.id, level);
          await press.editReply(`level ${level} removed.`);
          await press.message.edit(rolesView(guild));
          break;
        }

        default:
          break;
      }
    } catch (error) {
      console.warn('[slink] levelling setup skipped —', error?.message ?? error);
    }
  });
}
