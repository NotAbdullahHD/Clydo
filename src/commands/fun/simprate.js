import { rating } from '../../lib/ratings.js';

/** `,simprate [@user]` — deterministic, so the same person always scores the same. */

export const name = 'simprate';

export const prefix = (message) => rating(message, 'simprate');
