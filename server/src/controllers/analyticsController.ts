import { Request, Response } from "express";
import * as analyticsService from "../services/analyticsService";
import { apiResponse } from "../lib/respond";
import { optionalString } from "../lib/validate";

export const getDashboardStats = async (req: Request, res: Response) => {
  apiResponse(res, await analyticsService.getDashboardStats(), "Dashboard stats fetched successfully");
};

export const getCostBreakdown = async (req: Request, res: Response) => {
  const isMonthly = optionalString(req.query.period, "Period") === "month";
  apiResponse(res, await analyticsService.getCostBreakdown(isMonthly), "Cost breakdown fetched successfully");
};

export const getProjectProfitability = async (req: Request, res: Response) => {
  apiResponse(res, await analyticsService.getProjectProfitability(), "Project profitability report fetched successfully");
};
