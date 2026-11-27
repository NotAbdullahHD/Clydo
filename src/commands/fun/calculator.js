import { block, entry, panel, row } from '../../lib/theme.js';

/**
 * `,calc 2 + 2 * 3` — arithmetic, parsed.
 *
 * nothing is evaluated: a recursive descent parser walks the tokens itself, so a
 * message can never reach node's evaluator. powers, brackets, unary minus and the
 * four operators are the whole language.
 */

export const name = 'calculator';
export const names = ['calc', 'math'];

const OPERATORS = new Set(['+', '-', '*', '/', '%', '^']);

function tokensOf(input) {
  const normalised = input
    .replace(/[×xX]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/\*\*/g, '^')
    .replace(/,/g, '');

  const parts = normalised.match(/\d+(?:\.\d+)?|[+\-*/%^()]/g);
  if (!parts || parts.join('') !== normalised.replace(/\s+/g, '')) throw new Error('unreadable');
  if (parts.length > 60) throw new Error('too long');

  return parts;
}

function parse(tokens) {
  let index = 0;

  const peek = () => tokens[index];
  const take = () => tokens[index++];

  function expression() {
    let value = term();

    while (peek() === '+' || peek() === '-') {
      const op = take();
      const right = term();
      value = op === '+' ? value + right : value - right;
    }

    return value;
  }

  function term() {
    let value = power();

    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = take();
      const right = power();

      if ((op === '/' || op === '%') && right === 0) throw new Error('division by zero');
      value = op === '*' ? value * right : op === '/' ? value / right : value % right;
    }

    return value;
  }

  function power() {
    const base = unary();
    if (peek() === '^') {
      take();
      return base ** power();
    }

    return base;
  }

  function unary() {
    if (peek() === '-') { take(); return -unary(); }
    if (peek() === '+') { take(); return unary(); }

    return atom();
  }

  function atom() {
    const token = take();

    if (token === '(') {
      const value = expression();
      if (take() !== ')') throw new Error('unbalanced');
      return value;
    }

    if (!token || OPERATORS.has(token)) throw new Error('incomplete');

    return Number(token);
  }

  const result = expression();
  if (index !== tokens.length) throw new Error('trailing');

  return result;
}

const tidy = (value) => (Number.isInteger(value) ? String(value) : String(Number(value.toFixed(8))));

export async function prefix(message, args) {
  const input = args.join(' ').trim();

  if (!input) {
    await message.reply({
      embeds: [
        panel({
          title: 'calculator',
          description: block(
            row('usage', '`,calc (12 + 8) * 3`'),
            entry('supports', '`+` `-` `*` `/` `%` `^` and brackets.'),
          ),
        }),
      ],
      allowedMentions: { parse: [] },
    });
    return;
  }

  try {
    const result = parse(tokensOf(input));

    if (!Number.isFinite(result)) throw new Error('not finite');

    await message.reply({
      embeds: [
        panel({
          title: 'calculator',
          description: block(row('expression', `\`${input.slice(0, 200)}\``), entry('result', `**${tidy(result)}**`)),
        }),
      ],
      allowedMentions: { parse: [] },
    });
  } catch {
    await message.reply({
      embeds: [
        panel({
          title: 'calculator',
          description: block(
            entry('result', "that is not something i can add up"),
            row('usage', '`,calc 2 + 2 * 3`'),
          ),
        }),
      ],
      allowedMentions: { parse: [] },
    });
  }
}
