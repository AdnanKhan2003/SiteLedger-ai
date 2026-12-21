import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { body, FieldError, isApiError } from '../lib/respond';
import logger from '../lib/logger';

const DUPLICATE_KEY = 11000;

const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    let statusCode = 500;
    let message = 'Something went wrong. Try again.';
    let errors: FieldError[] | null = null;

    if (isApiError(err)) {
        statusCode = err.statusCode;
        message = err.message;
        errors = err.errors.length > 0 ? err.errors : null;
    } else if (err instanceof mongoose.Error.ValidationError) {
        statusCode = 400;
        errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
        message = errors[0]?.message ?? 'Validation failed.';
    } else if (err instanceof mongoose.Error.CastError) {
        statusCode = 400;
        message = `Invalid ${err.path}.`;
    } else if (err?.code === DUPLICATE_KEY) {
        statusCode = 409;
        message = `${Object.keys(err.keyValue ?? {})[0] ?? 'Record'} already exists.`;
    } else if (err?.expose === true && Number.isInteger(err.statusCode) && err.statusCode < 500) {
        statusCode = err.statusCode;
        message = err.message;
    } else {
        logger.error(`[500] ${err?.message}`, { stack: err?.stack, url: req.originalUrl, method: req.method });
    }

    res.status(statusCode).json(body(false, message, null, errors));
};

export default errorHandler;
