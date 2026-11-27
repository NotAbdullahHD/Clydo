import { rating } from '../../lib/ratings.js';

/** `,howhot [@user]` — deterministic, so the same person always scores the same. */

export const name = 'howhot';

export const prefix = (message) => rating(message, 'howhot');
