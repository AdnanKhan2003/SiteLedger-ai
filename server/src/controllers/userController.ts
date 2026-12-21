import { Request, Response } from 'express';
import User from '../models/User';
import Project from '../models/Project';
import { apiError, apiResponse } from '../lib/respond';
import { clearAnalyticsCache } from '../lib/redis';
import logger from '../lib/logger';

export const getWorkers = async (req: Request, res: Response) => {
    const currentUser = await User.findById((req as any).user.id);

    if (!currentUser) {
        throw apiError(404, 'User not found');
    }

    if (currentUser.role === 'admin') {
        const workers = await User.find({ role: 'worker', status: 'active' })
            .select('-passwordHash')
            .sort({ name: 1 });
        logger.debug('Admin fetched workers list', { count: workers.length });
        return apiResponse(res, workers);
    }

    if (currentUser.role === 'worker') {
        const projects = await Project.find({ workers: currentUser._id });

        const workerIds = new Set<string>();
        projects.forEach((project: any) => {
            project.workers.forEach((workerId: any) => {
                workerIds.add(workerId.toString());
            });
        });

        const workers = await User.find({
            _id: { $in: Array.from(workerIds) },
            role: 'worker',
            status: 'active'
        }).select('-passwordHash').sort({ name: 1 });

        logger.debug('Worker fetched co-workers list', { userId: currentUser._id.toString(), count: workers.length });
        return apiResponse(res, workers);
    }

    apiResponse(res, []);
};

export const getWorkerById = async (req: Request, res: Response) => {
    const currentUser = await User.findById((req as any).user.id);

    if (!currentUser || currentUser.role !== 'admin') {
        throw apiError(403, 'Access denied. Admin only.');
    }

    const worker = await User.findById(req.params.id).select('-passwordHash');
    if (!worker) throw apiError(404, 'Worker not found');

    logger.debug('Worker profile fetched', { workerId: req.params.id });
    apiResponse(res, worker);
};

export const updateWorker = async (req: Request, res: Response) => {
    const currentUser = await User.findById((req as any).user.id);

    if (!currentUser || currentUser.role !== 'admin') {
        throw apiError(403, 'Access denied. Admin only.');
    }

    const { name, phone, role, workerRole, specialty, dailyRate } = req.body;

    const updatedWorker = await User.findByIdAndUpdate(
        req.params.id,
        { name, phone, role, workerRole, specialty, dailyRate },
        { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!updatedWorker) throw apiError(404, 'Worker not found');

    await clearAnalyticsCache();
    logger.info('Worker updated', { workerId: req.params.id, updatedBy: currentUser._id.toString() });

    apiResponse(res, updatedWorker, 'Worker updated successfully');
};

export const deleteWorker = async (req: Request, res: Response) => {
    const currentUser = await User.findById((req as any).user.id);

    if (!currentUser || currentUser.role !== 'admin') {
        throw apiError(403, 'Access denied. Admin only.');
    }

    const deletedWorker = await User.findByIdAndUpdate(
        req.params.id,
        { status: 'inactive' },
        { new: true }
    );

    if (!deletedWorker) throw apiError(404, 'Worker not found');

    await clearAnalyticsCache();
    logger.info('Worker deactivated', { workerId: req.params.id, deactivatedBy: currentUser._id.toString() });

    apiResponse(res, null, 'Worker deleted successfully');
};
