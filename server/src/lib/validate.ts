import { apiError } from './respond';
import { toDay } from './dates';
import { BAD_REQUEST } from '../constants/http';

type Body = Record<string, unknown>;

const isBlank = (value: unknown) => value === undefined || value === null || value === '';

export const requestBody = (value: unknown): Body => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw apiError(BAD_REQUEST, 'Request body must be a JSON object');
    }
    return value as Body;
};

export const requiredString = (value: unknown, message: string) => {
    if (typeof value !== 'string' || !value) throw apiError(BAD_REQUEST, message);
    return value;
};

export const optionalString = (value: unknown, field: string) => {
    if (value === undefined || value === null) return undefined;
    if (typeof value !== 'string') throw apiError(BAD_REQUEST, `${field} must be text`);
    return value;
};

export const optionalNumber = (value: unknown, field: string) => {
    if (isBlank(value)) return undefined;
    const number = Number(value);
    if (!Number.isFinite(number)) throw apiError(BAD_REQUEST, `${field} must be a number`);
    return number;
};

export const optionalOneOf = <T extends string>(value: unknown, allowed: readonly T[], field: string) => {
    if (isBlank(value)) return undefined;
    if (!allowed.includes(value as T)) throw apiError(BAD_REQUEST, `${field} must be one of: ${allowed.join(', ')}`);
    return value as T;
};

export const optionalDay = (value: unknown) => (isBlank(value) ? undefined : toDay(value));

export const optionalDate = (value: unknown, field: string) => {
    if (isBlank(value)) return undefined;
    const date = new Date(value as string);
    if (typeof value !== 'string' || Number.isNaN(date.getTime())) throw apiError(BAD_REQUEST, `${field} must be a valid date`);
    return date;
};
