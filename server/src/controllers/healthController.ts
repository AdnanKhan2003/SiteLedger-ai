import { Request, Response } from 'express';
import mongoose from 'mongoose';
import redis, { isRedisConnected } from '../lib/redis';
import { apiResponse, body } from '../lib/respond';
import logger from '../lib/logger';
import { SERVICE_UNAVAILABLE } from '../constants/http';

const redisStatus = async () => {
    if (!redis) return 'DISABLED';
    if (!isRedisConnected) return 'DOWN';
    try {
        return (await redis.ping()) === 'PONG' ? 'UP' : 'DOWN';
    } catch {
        return 'DOWN';
    }
};

export const getHealth = async (req: Request, res: Response) => {
    const checks = {
        database: mongoose.connection.readyState === 1 ? 'UP' : 'DOWN',
        redis: await redisStatus(),
    };
    const status = checks.database === 'DOWN' ? 'DOWN' : checks.redis === 'DOWN' ? 'DEGRADED' : 'UP';

    if (status !== 'UP') logger.warn(`System health is ${status}`, checks);

    const data = { status, uptime: process.uptime(), timestamp: new Date().toISOString(), checks };
    if (status === 'DOWN') return res.status(SERVICE_UNAVAILABLE).json(body(false, 'Database is unavailable', data, null));
    apiResponse(res, data, 'Health check completed');
};
