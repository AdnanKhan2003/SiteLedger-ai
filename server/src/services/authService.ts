import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import * as userRepository from '../repositories/userRepository';
import { domainError } from '../lib/errors';
import { clearAnalyticsCache } from '../lib/redis';
import logger from '../lib/logger';
import { JWT_SECRET } from '../constants/env';
import { DEFAULT_SALT_ROUNDS } from '../constants/constants';

const TOKEN_TTL = '7d';

type RegisterInput = {
    name: string;
    email: string;
    password: string;
    phone?: string;
    specialty?: string;
    workerRole?: string;
    dailyRate?: number;
    photoUrl?: string;
};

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

export const registerWorker = async ({ password, ...profile }: RegisterInput) => {
    if (await userRepository.emailExists(profile.email)) throw domainError('conflict', 'Email already exists');

    const user = await userRepository.createUser({
        ...profile,
        passwordHash: await bcrypt.hash(password, DEFAULT_SALT_ROUNDS),
        role: 'worker',
        status: 'active',
    });
    await clearAnalyticsCache();

    logger.info('New worker registered', { email: profile.email, name: profile.name });
    return createSession(user);
};

export const login = async (email: string, password: string) => {
    const user = await userRepository.findUserByEmail(email);
    if (!user) throw domainError('unauthorized', 'Invalid credentials');

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw domainError('unauthorized', 'Invalid credentials');
    if (user.status === 'inactive') throw domainError('forbidden', 'Account is deactivated');

    logger.info('User logged in', { email, role: user.role });
    return createSession(user);
};

export const authenticate = async (token: string) => {
    let payload: string | jwt.JwtPayload;
    try {
        payload = jwt.verify(token, JWT_SECRET);
    } catch {
        throw domainError('unauthorized', 'Invalid or expired token');
    }

    const user = typeof payload === 'object' ? await userRepository.findUserById(payload.id) : null;
    if (!user || user.status === 'inactive') throw domainError('unauthorized', 'Account not found or deactivated');
    return user;
};
