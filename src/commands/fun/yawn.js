import { expression } from '../../lib/expression.js';

/** `,yawn [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'yawn';

export const prefix = (message) => expression(message, 'yawn');
