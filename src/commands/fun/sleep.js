import { expression } from '../../lib/expression.js';

/** `,sleep [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'sleep';

export const prefix = (message) => expression(message, 'sleep');
