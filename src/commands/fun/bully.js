import { expression } from '../../lib/expression.js';

/** `,bully [@user]` — carried by expression.js like the rest of the reactions. */

export const name = 'bully';

export const prefix = (message) => expression(message, 'bully');
