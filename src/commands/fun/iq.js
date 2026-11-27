import { rating } from '../../lib/ratings.js';

/** `,iq [@user]` — deterministic, so the same person always scores the same. */

export const name = 'iq';

export const prefix = (message) => rating(message, 'iq');
