import { expression } from '../../lib/expression.js';

/** `,feed [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'feed';

export const prefix = (message) => expression(message, 'feed');
