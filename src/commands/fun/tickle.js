import { expression } from '../../lib/expression.js';

/** `,tickle [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'tickle';

export const prefix = (message) => expression(message, 'tickle');
