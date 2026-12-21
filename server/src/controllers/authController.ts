import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { apiError, apiResponse } from '../lib/respond';
import { clearAnalyticsCache } from '../lib/redis';
import logger from '../lib/logger';
import { JWT_SECRET } from '../constants/env';

export const register = async (req: Request, res: Response) => {
    const { name, email, password, phone, specialty, workerRole, dailyRate, photoUrl } = req.body;

    if (!name || !email || !password) {
        throw apiError(400, 'Name, email, and password are required');
    }

    const existing = await User.findOne({ email });
    if (existing) throw apiError(400, 'Email already exists');

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = new User({
        name,
        email,
        passwordHash,
        role: 'worker',
        phone,
        specialty,
        workerRole,
        dailyRate: dailyRate ? Number(dailyRate) : undefined,
        photoUrl,
        status: 'active'
    });
    await newUser.save();
    await clearAnalyticsCache();

    logger.info('New worker registered', { email, name });

    const token = jwt.sign({ id: newUser._id, name: newUser.name, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });

    apiResponse(res, {
        token,
        user: {
            id: newUser._id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            phone: newUser.phone,
            workerRole: newUser.workerRole,
            specialty: newUser.specialty,
            dailyRate: newUser.dailyRate,
            photoUrl: newUser.photoUrl,
            status: newUser.status
        }
    }, 'Registration successful', 201);
};

export const login = async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        throw apiError(400, 'Email and password are required');
    }

    const user = await User.findOne({ email });
    if (!user) throw apiError(401, 'Invalid credentials');

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) throw apiError(401, 'Invalid credentials');
    if (user.status === 'inactive') throw apiError(403, 'Account is deactivated');

    logger.info('User logged in', { email, role: user.role });

    const token = jwt.sign({ id: user._id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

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
            status: user.status
        }
    }, 'Login successful');
};

export const getMe = async (req: Request, res: Response) => {
    const user = await User.findById((req as any).user.id).select('-passwordHash');
    logger.debug('User profile fetched', { userId: (req as any).user.id });
    apiResponse(res, user);
};
