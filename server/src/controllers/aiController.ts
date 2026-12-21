import { Request, Response } from 'express';
import * as aiService from '../services/aiService';
import { apiResponse } from '../lib/respond';
import { authUser } from '../middleware/auth';

export const getAIInsights = async (req: Request, res: Response) => {
    apiResponse(res, await aiService.getInsights(authUser(req)), 'AI insights generated successfully');
};
