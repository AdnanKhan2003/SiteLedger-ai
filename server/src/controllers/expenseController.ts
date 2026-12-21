import { Request, Response } from "express";
import Expense from "../models/Expense";
import { apiError, apiResponse } from "../lib/respond";
import { clearAnalyticsCache } from "../lib/redis";
import logger from "../lib/logger";

export const createExpense = async (req: Request, res: Response) => {
  const expense = new Expense(req.body);
  const saved = await expense.save();
  await clearAnalyticsCache();
  logger.info('Expense created', { expenseId: saved._id.toString() });
  apiResponse(res, saved, "Expense created successfully", 201);
};

export const getExpenses = async (req: Request, res: Response) => {
  const { projectId, category, start, end } = req.query;
  const query: any = {};
  if (projectId) query.project = projectId;
  if (category) query.category = category;
  if (start || end) {
    query.date = {};
    if (start) query.date.$gte = new Date(start as string);
    if (end) query.date.$lte = new Date(end as string);
  }

  const expenses = await Expense.find(query)
    .populate("project", "name")
    .sort({ date: -1 });
  logger.debug('Expenses fetched', { count: expenses.length });
  apiResponse(res, expenses, "Expenses fetched successfully");
};

export const getExpenseById = async (req: Request, res: Response) => {
  const expense = await Expense.findById(req.params.id).populate(
    "project",
    "name",
  );
  if (!expense) throw apiError(404, "Expense not found");
  logger.debug('Expense fetched by id', { expenseId: req.params.id });
  apiResponse(res, expense);
};

export const updateExpense = async (req: Request, res: Response) => {
  const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
  });
  await clearAnalyticsCache();
  logger.info('Expense updated', { expenseId: req.params.id });
  apiResponse(res, expense, "Expense updated successfully");
};

export const deleteExpense = async (req: Request, res: Response) => {
  await Expense.findByIdAndDelete(req.params.id);
  await clearAnalyticsCache();
  logger.info('Expense deleted', { expenseId: req.params.id });
  apiResponse(res, null, "Expense deleted successfully");
};
