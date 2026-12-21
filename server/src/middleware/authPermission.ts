import { Request, Response, NextFunction } from 'express';
import { apiError } from '../lib/respond';

export const authorizeRoles = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const user = (req as any).user;

        if (!user || !roles.includes(user.role)) {
            throw apiError(403, `Access denied. Role '${user?.role}' is not authorized.`);
        }

        next();
    };
};
