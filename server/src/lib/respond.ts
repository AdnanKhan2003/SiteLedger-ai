import { Response } from 'express';
import { OK } from '../constants/http';

type FieldError = { field: string; message: string };

type ApiError = Error & {
    isApiError: true;
    statusCode: number;
    errors: FieldError[];
};

type ApiBody<T> = {
    success: boolean;
    message: string;
    data: T | null;
    errors: FieldError[] | null;
};

const body = <T>(success: boolean, message: string, data: T | null, errors: FieldError[] | null): ApiBody<T> => ({
    success,
    message,
    data,
    errors,
});

const apiResponse = <T>(res: Response, data: T, message = 'Success', statusCode = OK) =>
    res.status(statusCode).json(body(true, message, data, null));

const apiError = (statusCode: number, message: string, errors: FieldError[] = []): ApiError =>
    Object.assign(new Error(message), { name: 'ApiError', isApiError: true as const, statusCode, errors });

const isApiError = (value: unknown): value is ApiError => value instanceof Error && 'isApiError' in value;

export type { ApiBody, ApiError, FieldError };

export { apiError, apiResponse, body, isApiError };
