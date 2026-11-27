import { rating } from '../../lib/ratings.js';

/** `,intelligence [@user]` — deterministic, so the same person always scores the same. */

export const name = 'intelligence';

export const prefix = (message) => rating(message, 'intelligence');
