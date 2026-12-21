import { Request, Response } from "express";
import * as analyticsService from "../services/analyticsService";
import { apiResponse } from "../lib/respond";

export const getDashboardStats = async (req: Request, res: Response) => {
  apiResponse(res, await analyticsService.getDashboardStats(), "Dashboard stats fetched successfully");
};

export const getCostBreakdown = async (req: Request, res: Response) => {
  apiResponse(res, await analyticsService.getCostBreakdown(req.query.period === "month"), "Cost breakdown fetched successfully");
};

export const getProjectProfitability = async (req: Request, res: Response) => {
  apiResponse(res, await analyticsService.getProjectProfitability(), "Project profitability report fetched successfully");
};
