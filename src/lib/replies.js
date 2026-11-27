/**
 * the written fun commands.
 *
 * one list per command, kept here so the command files stay short and every line
 * of copy lives in one place. nothing here is generated — a joke list that repeats
 * is still better than a bot that says the same thing twice in a row, so `pick`
 * avoids the previous line when it can.
 */

const recent = new Map();

/** a random entry, never the same one twice in a row for the same list. */
export function pick(list, id = 'generic', random = Math.random) {
  if (!list || list.length === 0) return '';

  const wanted = random();
  let index = Math.floor(wanted * list.length);

  if (list.length > 1 && list[index] === recent.get(id)) index = (index + 1) % list.length;

  recent.set(id, list[index]);

  return list[index];
}

export const eightball = [
  'yes.',
  'no.',
  'definitely.',
  'absolutely not.',
  'ask again later.',
  'the signs point to yes.',
  'do not count on it.',
  'without a doubt.',
  'my sources say no.',
  'outlook not so good.',
  'it is likely.',
  'very doubtful.',
  'you already know the answer.',
  'yes, but not today.',
  'no, and stop asking.',
  'that depends on how brave you are.',
  'the answer is in the other room.',
  'only if you go first.',
];

export const roasts = [
  'your search history is a cry for help.',
  'you type like the keyboard owes you money.',
  'you are the reason the mute button was invented.',
  'your opinions arrive pre-disagreed with.',
  'you have the confidence of a much smarter person.',
  'you are a whole group project by yourself, and nobody wants to be in it.',
  'your wifi router works harder than you do.',
  'you look like you argue with self-checkouts.',
  'your best idea this week was borrowing someone else\'s.',
  'you are proof that practice does not always help.',
  'your typos have their own fanbase.',
  'you think "later" is a plan.',
  'you are the human version of a loading bar stuck at ninety-nine.',
  'your presence makes a channel feel moderated.',
  'you have never once read a pinned message.',
  'your chair has done more for this server than you have.',
];

export const compliments = [
  'you make a channel worth reading.',
  'your taste is better than you let on.',
  'you are the calm in a noisy server.',
  'you type like someone who actually thought about it.',
  'you are funnier than the credit you get.',
  'people are nicer when you are around.',
  'you have excellent timing.',
  'you are the reason someone stayed in this server.',
  'your ideas land.',
  'you are good at this and it shows.',
  'you make the boring parts bearable.',
  'your last message made someone\'s day.',
  'you are a lot smarter than you pretend.',
  'you are doing better than you think.',
  'you have the best avatar in here.',
  'you would be a great group project partner.',
];

export const truths = [
  'what is the last thing you searched that you would not say out loud?',
  'who in this server do you talk to the most?',
  'what is the pettiest reason you have blocked someone?',
  'what is a compliment you have never received but want to?',
  'what would you delete from your last year if you could?',
  'which rule of this server have you broken in silence?',
  'what is the biggest lie on your profile?',
  'what do you pretend not to care about?',
  'what is the most you have ever spent on something pointless?',
  'whose message do you re-read before replying to?',
  'what is a thing you have never told your closest friend?',
  'what would you do with one day nobody could see?',
  'what is the worst advice you have ever followed?',
  'what do you still check even though it never helps?',
];

export const dares = [
  'send the last image in your gallery without looking at it.',
  'type your next five messages in capitals.',
  'change your nickname to whatever the person above you picks.',
  'voice a sentence in the voice channel, no text.',
  'send a compliment to the person you last argued with.',
  'set your status to a lyric you are embarrassed by for an hour.',
  'react to every message in this channel for ten minutes.',
  'send a message in the channel you never speak in.',
  'describe your day in exactly four words, no punctuation.',
  'send your oldest saved message.',
  'write a haiku about the person above you.',
  'post the first result of your last search.',
  'speak only in questions for five messages.',
  'tell the server one true, boring fact about yourself.',
];
