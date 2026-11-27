import { expression } from '../../lib/expression.js';

/** `,punch [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'punch';

export const prefix = (message) => expression(message, 'punch');
