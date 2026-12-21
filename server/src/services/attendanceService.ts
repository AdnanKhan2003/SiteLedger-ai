import Attendance from "../models/Attendance";
import User from "../models/User";
import * as attendanceRepository from "../repositories/attendanceRepository";
import { domainError } from "../lib/errors";
import { clearAnalyticsCache } from "../lib/redis";
import { isWithinADayOfToday } from "../lib/dates";
import logger from "../lib/logger";

type MarkInput = {
  workerId?: string;
  date: Date;
  timeIn?: Date;
  timeOut?: Date;
  status?: Attendance["status"];
  notes?: string;
};

export const markAttendance = async (user: User, input: MarkInput) => {
  const isWorker = user.role === "worker";
  const workerId = isWorker ? String(user._id) : input.workerId;
  const status = isWorker ? "pending" : input.status;

  if (!workerId) throw domainError("invalid", "Worker ID is required.");
  if (isWorker && !isWithinADayOfToday(input.date)) {
    throw domainError("invalid", "Workers can only mark attendance for today.");
  }

  const existing = await attendanceRepository.findAttendanceForDay(workerId, input.date);

  if (existing) {
    if (isWorker && existing.status !== "pending") {
      throw domainError("conflict", "Attendance for this day has already been verified.");
    }
    if (input.timeOut) existing.timeOut = input.timeOut;
    if (!isWorker && status) existing.status = status;

    await attendanceRepository.saveAttendance(existing);
    await clearAnalyticsCache();
    logger.info('Attendance updated', { workerId, date: input.date });
    return { record: existing, created: false };
  }

  const record = await attendanceRepository.createAttendance({
    worker: workerId,
    date: input.date,
    timeIn: input.timeIn,
    status: status || "present",
    notes: input.notes,
  });
  await clearAnalyticsCache();
  logger.info('Attendance marked', { workerId, date: input.date, status: record.status });
  return { record, created: true };
};

export const listAttendance = async (user: User, filters: { workerId?: string; date?: Date }) => {
  const workerId = user.role === "worker" ? String(user._id) : filters.workerId;
  const list = await attendanceRepository.listAttendance({ workerId, date: filters.date });
  logger.debug('Attendance fetched', { role: user.role, count: list.length });
  return list;
};
