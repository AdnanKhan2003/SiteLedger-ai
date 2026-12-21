import { Request, Response, NextFunction } from 'express';
import { apiError } from '../lib/respond';
import { authUser } from './auth';
import { FORBIDDEN } from '../constants/http';

export const authorizeRoles = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const { role } = authUser(req);

        if (!roles.includes(role)) {
            throw apiError(FORBIDDEN, `Access denied. Role '${role}' is not authorized.`);
        }

        next();
    };
};
