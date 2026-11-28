import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import { heading, payload, quiet, rule, shell, text } from '../../lib/card.js';
import { no, ok, say } from '../../lib/line.js';
import { allows, refusal } from '../../lib/perms.js';
import * as store from '../../lib/levelling.js';
import { palette, panel } from '../../lib/theme.js';

/**
 * `,levelling` — the panel and everything that configures it.
 *
 * setup opens the card; the rest are one-line settings changes for people who
 * would rather type than click: config, test, addxp, removexp, resetxp,
 * reset all and blacklist.
 */

export const name = 'levelling';
export const names = ['leveling'];

const custom = (action, guildId) => `lvl:${action}:${guildId}`;

const button = (customId, label, style = ButtonStyle.Secondary) => new ButtonBuilder()
  .setCustomId(customId)
  .setLabel(label)
  .setStyle(style);

const row = (buttons) => new ActionRowBuilder().addComponents(...buttons.filter(Boolean));

const usage = [
  '`levelling setup`  ·  the panel',
  '`levelling config`  ·  what it is set to, or `config xp 15 40`, `config cooldown 60`, `config curve linear|exponential|flat`, `config multiplier 1.5`, `config channel #here|none`, `config message <text>`, `config on|off`',
  '`levelling test`  ·  send the level up message here',
  '`levelling addxp @user 50`  ·  `removexp`  ·  `resetxp @user`  ·  `reset all`',
  '`levelling blacklist add #channel|@user|@role`  ·  `remove`  ·  `list`',
].join('\n');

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
  box.addTextDisplayComponents(quiet(`${settings.xpMin}–${settings.xpMax} xp a message  ·  ${settings.curve}  ·  ${settings.channelId ? `<#${settings.channelId}>` : 'announces where it happened'}  ·  ${settings.enabled ? 'on' : 'off'}`));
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
    `curve  ·  ${settings.curve}  ·  ${store.curves[settings.curve]?.note ?? ''}`,
    `multiplier  ·  ${settings.multiplier}×`,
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

/** who the command is aimed at: a mention, an id, or the author. */
const asUser = (message, value) => message.mentions.users.first()
  ?? (value && /^\d{17,20}$/.test(value) ? message.client.users.cache.get(value) ?? { id: value, username: value } : null);

/* ── the panel ────────────────────────────────────────────── */

async function panelCommand(message) {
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
          const answer = await ask(press, 'question 1/1: how much xp is a message worth? a range like 15-40, or one number.');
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

/* ── typed settings ───────────────────────────────────────── */

async function configCommand(message, args) {
  const guild = message.guild;
  const key = (args[0] ?? '').toLowerCase();
  const settings = store.config(guild.id);

  if (!key) {
    await message.reply({
      embeds: [panel({
        title: 'levelling config',
        description: [
          `announcement channel  ·  ${settings.channelId ? `<#${settings.channelId}>` : 'the active channel'}`,
          `xp per message  ·  ${settings.xpMin}–${settings.xpMax}`,
          `cooldown  ·  ${Math.round(settings.cooldown / 1000)}s`,
          `curve  ·  ${settings.curve}  ·  ${store.curves[settings.curve]?.note ?? ''}`,
          `multiplier  ·  ${settings.multiplier}×`,
          `status  ·  ${settings.enabled ? 'on' : 'off'}`,
          '',
          `-# level 5 needs ${store.totalFor(5, settings).toLocaleString('en-US')} xp  ·  level 10 needs ${store.totalFor(10, settings).toLocaleString('en-US')}`,
        ].join('\n'),
        footer: 'config xp · cooldown · curve · multiplier · channel · message · on|off',
      })],
    });
    return;
  }

  if (key === 'on' || key === 'off') {
    store.save(guild.id, { enabled: key === 'on' });
    await message.reply(ok(message, `levelling ${key}.`));
    return;
  }

  if (key === 'xp') {
    const numbers = args.slice(1).map(Number).filter(Number.isFinite);
    const min = numbers[0];
    const max = numbers[1] ?? min;

    if (!Number.isFinite(min) || min < 1 || max > 500 || max < min) {
      await message.reply(no('usage: `,levelling config xp 15 40` — 1 to 500, smallest first.'));
      return;
    }

    store.save(guild.id, { xpMin: min, xpMax: max });
    await message.reply(ok(message, `xp per message **${min}–${max}**.`));
    return;
  }

  if (key === 'cooldown') {
    const seconds = Number.parseInt(args[1], 10);
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 3600) {
      await message.reply(no('usage: `,levelling config cooldown 60` — seconds, 0 to 3600.'));
      return;
    }

    store.save(guild.id, { cooldown: seconds * 1000 });
    await message.reply(ok(message, `cooldown **${seconds}s**.`));
    return;
  }

  if (key === 'curve') {
    const curve = (args[1] ?? '').toLowerCase();
    if (!store.curves[curve]) {
      await message.reply(no(`pick one of: ${Object.keys(store.curves).map((name) => `\`${name}\``).join(', ')}.`));
      return;
    }

    store.save(guild.id, { curve });
    await message.reply(ok(message, `curve **${curve}** — ${store.curves[curve].note}.`));
    return;
  }

  if (key === 'multiplier') {
    const multiplier = Number.parseFloat(args[1]);
    if (!Number.isFinite(multiplier) || multiplier <= 0 || multiplier > 100) {
      await message.reply(no('usage: `,levelling config multiplier 1.5` — above 0, up to 100.'));
      return;
    }

    store.save(guild.id, { multiplier });
    await message.reply(ok(message, `multiplier **${multiplier}×**.`));
    return;
  }

  if (key === 'channel') {
    const channel = asChannel(guild, args.slice(1).join(' '));
    if (channel === undefined) {
      await message.reply(no('usage: `,levelling config channel #general` — or `none` for the active channel.'));
      return;
    }

    store.save(guild.id, { channelId: channel?.id ?? null });
    await message.reply(ok(message, `announcements in ${channel ? `<#${channel.id}>` : 'the active channel'}.`));
    return;
  }

  if (key === 'message') {
    const written = args.slice(1).join(' ').trim().slice(0, 300);
    if (!written) {
      await message.reply(no('usage: `,levelling config message {user} reached level {level}.`'));
      return;
    }

    store.save(guild.id, { message: written });
    await message.reply(ok(message, 'level up message saved.'));
    return;
  }

  await message.reply(no('unknown key — try `xp`, `cooldown`, `curve`, `multiplier`, `channel`, `message`, `on` or `off`.'));
}

/* ── xp tools ─────────────────────────────────────────────── */

async function testCommand(message) {
  const settings = store.config(message.guild.id);
  const state = store.profile(message.guild.id, message.author.id);

  await message.channel.send({
    content: store.fill(settings.message, {
      user: `<@${message.author.id}>`,
      level: state.level + 1,
      server: message.guild.name,
    }),
    allowedMentions: { parse: [] },
  });

  await message.reply(say(`that is what level ${state.level + 1} will look like${settings.channelId ? ` — the real one goes to <#${settings.channelId}>` : ''}.`));
}

async function xpCommand(message, args, sign) {
  const user = asUser(message, args[1]);
  const amount = Number.parseInt(args[2] ?? args[1], 10);

  if (!user || !Number.isFinite(amount) || amount < 1 || amount > 1_000_000) {
    await message.reply(no(`usage: \`,levelling ${sign > 0 ? 'addxp' : 'removexp'} @user 50\``));
    return;
  }

  const settings = store.config(message.guild.id);
  const current = store.profile(message.guild.id, user.id).xp;
  const next = store.setXp(message.guild.id, user.id, Math.max(0, current + sign * amount));

  await message.reply(ok(message, `**${user.username}** is on ${next.toLocaleString('en-US')} xp (level ${store.levelOf(next, settings)}).`));
}

async function resetCommand(message, args) {
  const target = (args[0] ?? '').toLowerCase();

  if (target === 'all') {
    const removed = store.resetGuild(message.guild.id);
    await message.reply(ok(message, `reset the whole server — ${removed} member${removed === 1 ? '' : 's'} cleared.`));
    return;
  }

  const user = asUser(message, args[0]);
  if (!user) {
    await message.reply(no('usage: `,levelling reset all` or `,levelling resetxp @user`.'));
    return;
  }

  store.resetUser(message.guild.id, user.id);
  await message.reply(ok(message, `**${user.username}** is back to level 0.`));
}

async function blacklistCommand(message, args) {
  const guild = message.guild;
  const action = (args[0] ?? 'list').toLowerCase();

  if (action === 'list') {
    const entries = store.blacklist(guild.id);
    await message.reply({
      embeds: [panel({
        title: 'levelling blacklist',
        description: entries.length
          ? entries.map((entry) => `${entry.kind}  ·  ${entry.kind === 'role' ? `<@&${entry.targetId}>` : entry.kind === 'channel' ? `<#${entry.targetId}>` : `<@${entry.targetId}>`}`).join('\n')
          : '-# nobody is excluded — everyone earns xp.',
        footer: 'blacklist add #channel|@user|@role  ·  blacklist remove <same>',
      })],
    });
    return;
  }

  if (action !== 'add' && action !== 'remove') {
    await message.reply(no('usage: `,levelling blacklist add #channel|@user|@role` or `list`.'));
    return;
  }

  const role = message.mentions.roles.first();
  const channel = message.mentions.channels.first();
  const user = message.mentions.users.first();

  let kind = null;
  let targetId = null;

  if (channel) { kind = 'channel'; targetId = channel.id; }
  else if (role) { kind = 'role'; targetId = role.id; }
  else if (user) { kind = 'user'; targetId = user.id; }
  else {
    const raw = (args[1] ?? '').replace(/[<@&#!>]/g, '');
    if (/^\d{17,20}$/.test(raw)) {
      targetId = raw;
      kind = guild.roles.cache.has(raw) ? 'role' : guild.channels.cache.has(raw) ? 'channel' : 'user';
    }
  }

  if (!kind || !targetId) {
    await message.reply(no('mention a channel, role or member — or give its id.'));
    return;
  }

  if (action === 'add') store.block(guild.id, kind, targetId);
  else store.unblock(guild.id, kind, targetId);

  const label = kind === 'role' ? `<@&${targetId}>` : kind === 'channel' ? `<#${targetId}>` : `<@${targetId}>`;
  await message.reply(ok(message, `${label} ${action === 'add' ? 'will not earn xp' : 'earns xp again'}.`));
}

/* ── the command ──────────────────────────────────────────── */

export async function prefix(message, args) {
  if (!message.guild) return;

  const sub = (args[0] ?? '').toLowerCase();

  if (!sub || sub === 'setup') {
    await panelCommand(message);
    return;
  }

  if (!allows(message.member, 'alias')) {
    await message.reply(no(refusal('alias')));
    return;
  }

  const rest = args.slice(1);

  switch (sub) {
    case 'config':
      await configCommand(message, rest);
      break;

    case 'test':
      await testCommand(message);
      break;

    case 'addxp':
      await xpCommand(message, args, 1);
      break;

    case 'removexp':
      await xpCommand(message, args, -1);
      break;

    case 'resetxp':
      await resetCommand(message, rest);
      break;

    case 'reset':
      await resetCommand(message, rest);
      break;

    case 'blacklist':
      await blacklistCommand(message, rest);
      break;

    default:
      await message.reply(say(usage));
  }
}
