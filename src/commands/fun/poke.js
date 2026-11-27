import { expression } from '../../lib/expression.js';

/** `,poke [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'poke';

export const prefix = (message) => expression(message, 'poke');
