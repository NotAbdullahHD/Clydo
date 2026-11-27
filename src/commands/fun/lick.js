import { expression } from '../../lib/expression.js';

/** `,lick [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'lick';

export const prefix = (message) => expression(message, 'lick');
