import { rating } from '../../lib/ratings.js';

/** `,howlesbian [@user]` — deterministic, so the same person always scores the same. */

export const name = 'howlesbian';

export const prefix = (message) => rating(message, 'howlesbian');
