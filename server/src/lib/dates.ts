import { apiError } from './respond';
import { BAD_REQUEST } from '../constants/http';

const DAY_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const startOfMonth = () => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
};

export const toDay = (value: unknown) => {
    const day = typeof value === 'string' && DAY_FORMAT.test(value) ? new Date(`${value}T00:00:00.000Z`) : null;
    if (!day || Number.isNaN(day.getTime())) throw apiError(BAD_REQUEST, 'Date must be in YYYY-MM-DD format');
    return day;
};

export const isWithinADayOfToday = (day: Date) => {
    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return Math.abs(day.getTime() - today) <= ONE_DAY_MS;
};
