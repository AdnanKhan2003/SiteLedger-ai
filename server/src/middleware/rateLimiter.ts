import rateLimit from 'express-rate-limit';
import { apiError } from '../lib/respond';

export const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => {
        next(apiError(429, 'Too many login attempts, please try again after 15 minutes'));
    },
});
