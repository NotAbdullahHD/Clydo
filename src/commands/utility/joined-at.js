import { say } from '../../lib/line.js';
import { stamp } from '../../lib/time.js';

/** `,joined-at [@user]` — when they walked in. */

export const name = 'joined-at';
export const names = ['joinedat', 'joined'];

export async function prefix(message) {
  const member = message.mentions.members.first() ?? message.member;

  if (!member?.joinedTimestamp) {
    await message.reply(say('i cannot see that member.'));
    return;
  }

  await message.reply(say(
    `**${member.user.username}** — joined ${stamp(member.joinedTimestamp)} (${stamp(member.joinedTimestamp, 'f')}).`,
  ));
}
