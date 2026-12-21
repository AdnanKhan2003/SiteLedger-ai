import { Request, Response } from 'express';
import * as workerService from '../services/workerService';
import { USER_ROLES } from '../models/User';
import { apiResponse } from '../lib/respond';
import { optionalNumber, optionalOneOf, optionalString, requestBody } from '../lib/validate';
import { authUser } from '../middleware/auth';

export const getWorkers = async (req: Request, res: Response) => {
    apiResponse(res, await workerService.listWorkers(authUser(req)));
};

export const getWorkerById = async (req: Request<{ id: string }>, res: Response) => {
    apiResponse(res, await workerService.getWorker(req.params.id));
};

export const updateWorker = async (req: Request<{ id: string }>, res: Response) => {
    const body = requestBody(req.body);
    const worker = await workerService.updateWorker(authUser(req), req.params.id, {
        name: optionalString(body.name, 'Name'),
        phone: optionalString(body.phone, 'Phone'),
        role: optionalOneOf(body.role, USER_ROLES, 'Role'),
        workerRole: optionalString(body.workerRole, 'Worker role'),
        specialty: optionalString(body.specialty, 'Specialty'),
        dailyRate: optionalNumber(body.dailyRate, 'Daily rate'),
    });
    apiResponse(res, worker, 'Worker updated successfully');
};

export const deleteWorker = async (req: Request<{ id: string }>, res: Response) => {
    await workerService.deactivateWorker(authUser(req), req.params.id);
    apiResponse(res, null, 'Worker deleted successfully');
};
