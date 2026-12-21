import User from '../models/User';
import * as userRepository from '../repositories/userRepository';
import * as projectRepository from '../repositories/projectRepository';
import { domainError } from '../lib/errors';
import { clearAnalyticsCache } from '../lib/redis';
import logger from '../lib/logger';

type WorkerProfile = Parameters<typeof userRepository.updateWorkerProfile>[1];

export const listWorkers = async (user: User) => {
    const ids = user.role === 'worker' ? await projectRepository.listCoworkerIds(String(user._id)) : undefined;
    const workers = await userRepository.listActiveWorkers(ids);
    logger.debug('Workers fetched', { role: user.role, count: workers.length });
    return workers;
};

export const getWorker = async (id: string) => {
    const worker = await userRepository.findUserById(id);
    if (!worker) throw domainError('not_found', 'Worker not found');
    logger.debug('Worker profile fetched', { workerId: id });
    return worker;
};

export const updateWorker = async (admin: User, id: string, profile: WorkerProfile) => {
    const worker = await userRepository.updateWorkerProfile(id, profile);
    if (!worker) throw domainError('not_found', 'Worker not found');

    await clearAnalyticsCache();
    logger.info('Worker updated', { workerId: id, updatedBy: String(admin._id) });
    return worker;
};

export const deactivateWorker = async (admin: User, id: string) => {
    const worker = await userRepository.deactivateUser(id);
    if (!worker) throw domainError('not_found', 'Worker not found');

    await projectRepository.removeWorkerFromProjects(id);
    await clearAnalyticsCache();
    logger.info('Worker deactivated', { workerId: id, deactivatedBy: String(admin._id) });
};
