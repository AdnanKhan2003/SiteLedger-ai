import { Request, Response } from "express";
import Attendance from "../models/Attendance";
import { apiError, apiResponse } from "../lib/respond";
import { clearAnalyticsCache } from "../lib/redis";
import { isWithinADayOfToday, toDay } from "../lib/dates";
import logger from "../lib/logger";
import { authUser } from "../middleware/auth";
import { CREATED, BAD_REQUEST, CONFLICT } from '../constants/http';

export const markAttendance = async (req: Request, res: Response) => {
  const user = authUser(req);
  const isWorker = user.role === "worker";
  const { timeIn, timeOut, notes } = req.body;
  const workerId = isWorker ? user._id : req.body.workerId;
  const status = isWorker ? "pending" : req.body.status;
  const date = toDay(req.body.date);

  if (!workerId) throw apiError(BAD_REQUEST, "Worker ID is required.");
  if (isWorker && !isWithinADayOfToday(date)) {
    throw apiError(BAD_REQUEST, "Workers can only mark attendance for today.");
  }

  const existing = await Attendance.findOne({ worker: workerId, date });

  if (existing) {
    if (isWorker && existing.status !== "pending") {
      throw apiError(CONFLICT, "Attendance for this day has already been verified.");
    }
    if (timeOut) existing.timeOut = timeOut;
    if (!isWorker && status) existing.status = status;

    await existing.save();
    await clearAnalyticsCache();
    logger.info('Attendance updated', { workerId, date });
    return apiResponse(res, existing, "Attendance updated successfully");
  }

  const saved = await Attendance.create({ worker: workerId, date, timeIn, status: status || "present", notes });
  await clearAnalyticsCache();
  logger.info('Attendance marked', { workerId, date, status: saved.status });
  apiResponse(res, saved, "Attendance marked successfully", CREATED);
};

export const getAttendance = async (req: Request, res: Response) => {
  const user = authUser(req);
  const { date, workerId } = req.query;
  const query: Record<string, unknown> = {};

  if (user.role === "worker") query.worker = user._id;
  else if (workerId) query.worker = workerId;

  if (date) query.date = toDay(date);

  const list = await Attendance.find(query).populate("worker", "name workerRole");
  logger.debug('Attendance fetched', { role: user.role, count: list.length });
  apiResponse(res, list, "Attendance fetched successfully");
};
