import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { body, FieldError, isApiError } from '../lib/respond';
import { ErrorKind, isDomainError } from '../lib/errors';
import logger from '../lib/logger';
import { BAD_REQUEST, CONFLICT, FORBIDDEN, INTERNAL_SERVER_ERROR, NOT_FOUND, UNAUTHORIZED } from '../constants/http';

const DUPLICATE_KEY = 11000;

const STATUS_BY_KIND: Record<ErrorKind, number> = {
    invalid: BAD_REQUEST,
    unauthorized: UNAUTHORIZED,
    forbidden: FORBIDDEN,
    not_found: NOT_FOUND,
    conflict: CONFLICT,
};

const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    let statusCode = INTERNAL_SERVER_ERROR;
    let message = 'Something went wrong. Try again.';
    let errors: FieldError[] | null = null;

    if (isDomainError(err)) {
        statusCode = STATUS_BY_KIND[err.kind];
        message = err.message;
    } else if (isApiError(err)) {
        statusCode = err.statusCode;
        message = err.message;
        errors = err.errors.length > 0 ? err.errors : null;
    } else if (err instanceof mongoose.Error.ValidationError) {
        statusCode = BAD_REQUEST;
        errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
        message = errors[0]?.message ?? 'Validation failed.';
    } else if (err instanceof mongoose.Error.CastError) {
        statusCode = BAD_REQUEST;
        message = `Invalid ${err.path}.`;
    } else if (err?.code === DUPLICATE_KEY) {
        statusCode = CONFLICT;
        message = `${Object.keys(err.keyValue ?? {})[0] ?? 'Record'} already exists.`;
    } else if (err?.expose === true && Number.isInteger(err.statusCode) && err.statusCode < INTERNAL_SERVER_ERROR) {
        statusCode = err.statusCode;
        message = err.message;
    } else {
        logger.error(`[500] ${err?.message}`, { stack: err?.stack, url: req.originalUrl, method: req.method });
    }

    res.status(statusCode).json(body(false, message, null, errors));
};

export default errorHandler;
