import { Request, Response } from 'express';
import * as authService from '../services/authService';
import { apiResponse } from '../lib/respond';
import { optionalNumber, optionalString, requestBody, requiredString } from '../lib/validate';
import { authUser } from '../middleware/auth';
import { CREATED } from '../constants/http';

const REGISTER_REQUIRED = 'Name, email, and password are required';
const LOGIN_REQUIRED = 'Email and password are required';

export const register = async (req: Request, res: Response) => {
    const body = requestBody(req.body);
    const session = await authService.registerWorker({
        name: requiredString(body.name, REGISTER_REQUIRED),
        email: requiredString(body.email, REGISTER_REQUIRED),
        password: requiredString(body.password, REGISTER_REQUIRED),
        phone: optionalString(body.phone, 'Phone'),
        specialty: optionalString(body.specialty, 'Specialty'),
        workerRole: optionalString(body.workerRole, 'Worker role'),
        dailyRate: optionalNumber(body.dailyRate, 'Daily rate'),
        photoUrl: optionalString(body.photoUrl, 'Photo URL'),
    });
    apiResponse(res, session, 'Registration successful', CREATED);
};

export const login = async (req: Request, res: Response) => {
    const body = requestBody(req.body);
    const session = await authService.login(
        requiredString(body.email, LOGIN_REQUIRED),
        requiredString(body.password, LOGIN_REQUIRED)
    );
    apiResponse(res, session, 'Login successful');
};

export const getMe = async (req: Request, res: Response) => {
    apiResponse(res, authUser(req));
};
