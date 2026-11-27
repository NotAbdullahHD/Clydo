import { rating } from '../../lib/ratings.js';

/** `,dumb [@user]` — deterministic, so the same person always scores the same. */

export const name = 'dumb';

export const prefix = (message) => rating(message, 'dumb');
