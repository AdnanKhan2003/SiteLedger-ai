import rateLimit from 'express-rate-limit';
import { apiError } from '../lib/respond';
import { TOO_MANY_REQUESTS } from '../constants/http';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_ATTEMPTS_PER_WINDOW = 20;

export const authRateLimiter = rateLimit({
    windowMs: LOGIN_WINDOW_MS,
    limit: LOGIN_ATTEMPTS_PER_WINDOW,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => {
        next(apiError(TOO_MANY_REQUESTS, 'Too many login attempts, please try again after 15 minutes'));
    },
});
