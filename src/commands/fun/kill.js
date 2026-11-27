import { expression } from '../../lib/expression.js';

/** `,kill [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'kill';

export const prefix = (message) => expression(message, 'kill');
