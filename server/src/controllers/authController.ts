import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { apiError, apiResponse } from '../lib/respond';
import { clearAnalyticsCache } from '../lib/redis';
import logger from '../lib/logger';
import { JWT_SECRET } from '../constants/env';
import { DEFAULT_SALT_ROUNDS } from '../constants/constants';
import { authUser } from '../middleware/auth';
import { OK, CREATED, BAD_REQUEST, UNAUTHORIZED, FORBIDDEN, CONFLICT } from '../constants/http';

const TOKEN_TTL = '7d';

const sendAuth = (res: Response, user: User, message: string, statusCode = OK) => {
    const token = jwt.sign({ id: user._id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: TOKEN_TTL });

    apiResponse(res, {
        token,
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
    }, message, statusCode);
};

export const register = async (req: Request, res: Response) => {
    const { name, email, password, phone, specialty, workerRole, dailyRate, photoUrl } = req.body;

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
    sendAuth(res, user, 'Registration successful', CREATED);
};

export const login = async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        throw apiError(BAD_REQUEST, 'Email and password are required');
    }

    const user = await User.findOne({ email });
    if (!user) throw apiError(UNAUTHORIZED, 'Invalid credentials');

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw apiError(UNAUTHORIZED, 'Invalid credentials');
    if (user.status === 'inactive') throw apiError(FORBIDDEN, 'Account is deactivated');

    logger.info('User logged in', { email, role: user.role });
    sendAuth(res, user, 'Login successful');
};

export const getMe = async (req: Request, res: Response) => {
    apiResponse(res, authUser(req));
};
