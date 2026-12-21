import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../constants/env';
import User, { IUser } from '../models/User';
import { apiError } from '../lib/respond';

declare global {
    namespace Express {
        interface Request {
            user?: IUser;
        }
    }
}

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) throw apiError(401, 'Access denied, token missing');

    let payload: string | jwt.JwtPayload;
    try {
        payload = jwt.verify(token, JWT_SECRET);
    } catch {
        throw apiError(401, 'Invalid or expired token');
    }

    const user = typeof payload === 'object' ? await User.findById(payload.id).select('-passwordHash') : null;
    if (!user || user.status === 'inactive') throw apiError(401, 'Account not found or deactivated');

    req.user = user;
    next();
};

export const authUser = (req: Request): IUser => {
    if (!req.user) throw apiError(401, 'Not authenticated');
    return req.user;
};
