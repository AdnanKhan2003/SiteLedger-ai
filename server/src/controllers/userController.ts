import { Request, Response } from 'express';
import User from '../models/User';
import Project from '../models/Project';
import { apiError, apiResponse } from '../lib/respond';
import { clearAnalyticsCache } from '../lib/redis';
import logger from '../lib/logger';
import { authUser } from '../middleware/auth';
import { NOT_FOUND } from '../constants/http';

export const getWorkers = async (req: Request, res: Response) => {
    const user = authUser(req);
    const filter: Record<string, unknown> = { role: 'worker', status: 'active' };

    if (user.role === 'worker') {
        const projects = await Project.find({ workers: user._id }, 'workers');
        filter._id = { $in: projects.flatMap((project) => project.workers) };
    }

    const workers = await User.find(filter).select('-passwordHash').sort({ name: 1 });
    logger.debug('Workers fetched', { role: user.role, count: workers.length });
    apiResponse(res, workers);
};

export const getWorkerById = async (req: Request, res: Response) => {
    const worker = await User.findById(req.params.id).select('-passwordHash');
    if (!worker) throw apiError(NOT_FOUND, 'Worker not found');

    logger.debug('Worker profile fetched', { workerId: req.params.id });
    apiResponse(res, worker);
};

export const updateWorker = async (req: Request, res: Response) => {
    const { name, phone, role, workerRole, specialty, dailyRate } = req.body;

    const updatedWorker = await User.findByIdAndUpdate(
        req.params.id,
        { name, phone, role, workerRole, specialty, dailyRate },
        { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!updatedWorker) throw apiError(NOT_FOUND, 'Worker not found');

    await clearAnalyticsCache();
    logger.info('Worker updated', { workerId: req.params.id, updatedBy: String(authUser(req)._id) });

    apiResponse(res, updatedWorker, 'Worker updated successfully');
};

export const deleteWorker = async (req: Request, res: Response) => {
    const deletedWorker = await User.findByIdAndUpdate(req.params.id, { status: 'inactive' }, { new: true });
    if (!deletedWorker) throw apiError(NOT_FOUND, 'Worker not found');

    await Project.updateMany({ workers: deletedWorker._id }, { $pull: { workers: deletedWorker._id } });
    await clearAnalyticsCache();
    logger.info('Worker deactivated', { workerId: req.params.id, deactivatedBy: String(authUser(req)._id) });

    apiResponse(res, null, 'Worker deleted successfully');
};
