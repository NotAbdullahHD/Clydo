import { rating } from '../../lib/ratings.js';

/** `,toxic [@user]` — deterministic, so the same person always scores the same. */

export const name = 'toxic';

export const prefix = (message) => rating(message, 'toxic');
