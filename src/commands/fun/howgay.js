import { rating } from '../../lib/ratings.js';

/** `,howgay [@user]` — deterministic, so the same person always scores the same. */

export const name = 'howgay';

export const prefix = (message) => rating(message, 'howgay');
