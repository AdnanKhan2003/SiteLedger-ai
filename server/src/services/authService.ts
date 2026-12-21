import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { apiError } from '../lib/respond';
import { clearAnalyticsCache } from '../lib/redis';
import logger from '../lib/logger';
import { JWT_SECRET } from '../constants/env';
import { DEFAULT_SALT_ROUNDS } from '../constants/constants';
import { BAD_REQUEST, UNAUTHORIZED, FORBIDDEN, CONFLICT } from '../constants/http';

const TOKEN_TTL = '7d';

const createSession = (user: User) => ({
    token: jwt.sign({ id: user._id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: TOKEN_TTL }),
    user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        workerRole: user.workerRole,
        specialty: user.specialty,
        dailyRate: user.dailyRate,
        photoUrl: user.photoUrl,
        status: user.status,
    },
});

export const registerWorker = async (input: Record<string, any>) => {
    const { name, email, password, phone, specialty, workerRole, dailyRate, photoUrl } = input;

    if (!name || !email || !password) {
        throw apiError(BAD_REQUEST, 'Name, email, and password are required');
    }

    if (await User.exists({ email })) throw apiError(CONFLICT, 'Email already exists');

    const user = await User.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, DEFAULT_SALT_ROUNDS),
        role: 'worker',
        phone,
        specialty,
        workerRole,
        dailyRate: dailyRate ? Number(dailyRate) : undefined,
        photoUrl,
        status: 'active',
    });
    await clearAnalyticsCache();

    logger.info('New worker registered', { email, name });
    return createSession(user);
};

export const login = async (email: unknown, password: unknown) => {
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        throw apiError(BAD_REQUEST, 'Email and password are required');
    }

    const user = await User.findOne({ email });
    if (!user) throw apiError(UNAUTHORIZED, 'Invalid credentials');

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw apiError(UNAUTHORIZED, 'Invalid credentials');
    if (user.status === 'inactive') throw apiError(FORBIDDEN, 'Account is deactivated');

    logger.info('User logged in', { email, role: user.role });
    return createSession(user);
};
