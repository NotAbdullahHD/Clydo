import { rating } from '../../lib/ratings.js';

/** `,brainrate [@user]` — deterministic, so the same person always scores the same. */

export const name = 'brainrate';

export const prefix = (message) => rating(message, 'brainrate');
