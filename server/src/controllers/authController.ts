import { Request, Response } from 'express';
import * as authService from '../services/authService';
import { apiResponse } from '../lib/respond';
import { authUser } from '../middleware/auth';
import { CREATED } from '../constants/http';

export const register = async (req: Request, res: Response) => {
    apiResponse(res, await authService.registerWorker(req.body), 'Registration successful', CREATED);
};

export const login = async (req: Request, res: Response) => {
    apiResponse(res, await authService.login(req.body.email, req.body.password), 'Login successful');
};

export const getMe = async (req: Request, res: Response) => {
    apiResponse(res, authUser(req));
};
