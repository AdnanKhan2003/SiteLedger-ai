import Attendance from "../models/Attendance";
import User from "../models/User";
import { apiError } from "../lib/respond";
import { clearAnalyticsCache } from "../lib/redis";
import { isWithinADayOfToday, toDay } from "../lib/dates";
import logger from "../lib/logger";
import { BAD_REQUEST, CONFLICT } from "../constants/http";

type MarkInput = { workerId?: string; date?: unknown; timeIn?: Date; timeOut?: Date; status?: Attendance["status"]; notes?: string };

export const markAttendance = async (user: User, input: MarkInput) => {
  const isWorker = user.role === "worker";
  const workerId = isWorker ? user._id : input.workerId;
  const status = isWorker ? "pending" : input.status;
  const date = toDay(input.date);

  if (!workerId) throw apiError(BAD_REQUEST, "Worker ID is required.");
  if (isWorker && !isWithinADayOfToday(date)) {
    throw apiError(BAD_REQUEST, "Workers can only mark attendance for today.");
  }

  const existing = await Attendance.findOne({ worker: workerId, date });

  if (existing) {
    if (isWorker && existing.status !== "pending") {
      throw apiError(CONFLICT, "Attendance for this day has already been verified.");
    }
    if (input.timeOut) existing.timeOut = input.timeOut;
    if (!isWorker && status) existing.status = status;

    await existing.save();
    await clearAnalyticsCache();
    logger.info('Attendance updated', { workerId, date });
    return { record: existing, created: false };
  }

  const record = await Attendance.create({ worker: workerId, date, timeIn: input.timeIn, status: status || "present", notes: input.notes });
  await clearAnalyticsCache();
  logger.info('Attendance marked', { workerId, date, status: record.status });
  return { record, created: true };
};

export const listAttendance = async (user: User, filters: { date?: unknown; workerId?: unknown }) => {
  const query: Record<string, unknown> = {};

  if (user.role === "worker") query.worker = user._id;
  else if (filters.workerId) query.worker = filters.workerId;

  if (filters.date) query.date = toDay(filters.date);

  const list = await Attendance.find(query).populate("worker", "name workerRole");
  logger.debug('Attendance fetched', { role: user.role, count: list.length });
  return list;
};
