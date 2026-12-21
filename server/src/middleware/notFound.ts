import { Request, Response, NextFunction } from 'express';
import { apiError } from '../lib/respond';

const notFound = (req: Request, res: Response, next: NextFunction) => {
    next(apiError(404, `Not Found - ${req.originalUrl}`));
};

export default notFound;
