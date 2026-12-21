import { Request, Response } from "express";
import * as attendanceService from "../services/attendanceService";
import { ATTENDANCE_STATUSES } from "../models/Attendance";
import { apiResponse } from "../lib/respond";
import { toDay } from "../lib/dates";
import { optionalDate, optionalDay, optionalOneOf, optionalString, requestBody } from "../lib/validate";
import { authUser } from "../middleware/auth";
import { CREATED } from '../constants/http';

export const markAttendance = async (req: Request, res: Response) => {
  const body = requestBody(req.body);
  const { record, created } = await attendanceService.markAttendance(authUser(req), {
    workerId: optionalString(body.workerId, "Worker ID"),
    date: toDay(body.date),
    timeIn: optionalDate(body.timeIn, "Time in"),
    timeOut: optionalDate(body.timeOut, "Time out"),
    status: optionalOneOf(body.status, ATTENDANCE_STATUSES, "Status"),
    notes: optionalString(body.notes, "Notes"),
  });
  if (created) return apiResponse(res, record, "Attendance marked successfully", CREATED);
  apiResponse(res, record, "Attendance updated successfully");
};

export const getAttendance = async (req: Request, res: Response) => {
  const list = await attendanceService.listAttendance(authUser(req), {
    workerId: optionalString(req.query.workerId, "Worker ID"),
    date: optionalDay(req.query.date),
  });
  apiResponse(res, list, "Attendance fetched successfully");
};
