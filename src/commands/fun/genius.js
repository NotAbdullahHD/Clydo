import { rating } from '../../lib/ratings.js';

/** `,genius [@user]` — deterministic, so the same person always scores the same. */

export const name = 'genius';

export const prefix = (message) => rating(message, 'genius');
