import { Request, Response, NextFunction } from 'express';
import { apiError } from '../lib/respond';
import { NOT_FOUND } from '../constants/http';

const notFound = (req: Request, res: Response, next: NextFunction) => {
    next(apiError(NOT_FOUND, `Not Found - ${req.originalUrl}`));
};

export default notFound;
