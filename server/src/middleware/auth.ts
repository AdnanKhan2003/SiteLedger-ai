import { Request, Response, NextFunction } from 'express';
import User from '../models/User';
import { authenticate } from '../services/authService';
import { apiError } from '../lib/respond';
import { UNAUTHORIZED } from '../constants/http';

declare global {
    namespace Express {
        interface Request {
            user?: User;
        }
    }
}

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) throw apiError(UNAUTHORIZED, 'Access denied, token missing');

    req.user = await authenticate(token);
    next();
};

export const authUser = (req: Request): User => {
    if (!req.user) throw apiError(UNAUTHORIZED, 'Not authenticated');
    return req.user;
};
