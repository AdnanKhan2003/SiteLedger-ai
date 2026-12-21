import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../constants/env';
import { apiError } from '../lib/respond';

export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        throw apiError(401, 'Access denied, token missing');
    }

    try {
        (req as any).user = jwt.verify(token, JWT_SECRET);
    } catch {
        throw apiError(403, 'Invalid token');
    }
    next();
};
