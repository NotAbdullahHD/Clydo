import { expression } from '../../lib/expression.js';

/** `,cuddle [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'cuddle';

export const prefix = (message) => expression(message, 'cuddle');
