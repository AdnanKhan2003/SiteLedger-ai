import { Request, Response } from "express";
import * as attendanceService from "../services/attendanceService";
import { apiResponse } from "../lib/respond";
import { authUser } from "../middleware/auth";
import { CREATED } from '../constants/http';

export const markAttendance = async (req: Request, res: Response) => {
  const { record, created } = await attendanceService.markAttendance(authUser(req), req.body);
  if (created) return apiResponse(res, record, "Attendance marked successfully", CREATED);
  apiResponse(res, record, "Attendance updated successfully");
};

export const getAttendance = async (req: Request, res: Response) => {
  const list = await attendanceService.listAttendance(authUser(req), req.query);
  apiResponse(res, list, "Attendance fetched successfully");
};
