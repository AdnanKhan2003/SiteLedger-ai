import { Request, Response } from "express";
import Expense from "../models/Expense";
import { apiError, apiResponse } from "../lib/respond";
import { clearAnalyticsCache } from "../lib/redis";
import { saveChanges } from "../lib/saveChanges";
import { withTotals } from "../lib/totals";
import logger from "../lib/logger";
import { CREATED, NOT_FOUND } from '../constants/http';

export const createExpense = async (req: Request, res: Response) => {
  const saved = await Expense.create(withTotals(req.body, "price"));
  await clearAnalyticsCache();
  logger.info('Expense created', { expenseId: saved._id.toString() });
  apiResponse(res, saved, "Expense created successfully", CREATED);
};

export const getExpenses = async (req: Request, res: Response) => {
  const { projectId, category, start, end } = req.query;
  const query: Record<string, unknown> = {};
  if (projectId) query.project = projectId;
  if (category) query.category = category;
  if (start || end) {
    query.invoiceDate = {
      ...(start && { $gte: new Date(start as string) }),
      ...(end && { $lte: new Date(end as string) }),
    };
  }

  const expenses = await Expense.find(query)
    .populate("project", "name")
    .sort({ invoiceDate: -1 });
  logger.debug('Expenses fetched', { count: expenses.length });
  apiResponse(res, expenses, "Expenses fetched successfully");
};

export const getExpenseById = async (req: Request, res: Response) => {
  const expense = await Expense.findById(req.params.id).populate("project", "name");
  if (!expense) throw apiError(NOT_FOUND, "Expense not found");
  logger.debug('Expense fetched by id', { expenseId: req.params.id });
  apiResponse(res, expense);
};

export const updateExpense = async (req: Request, res: Response) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw apiError(NOT_FOUND, "Expense not found");

  await saveChanges(expense, withTotals(req.body, "price"));
  await clearAnalyticsCache();
  logger.info('Expense updated', { expenseId: req.params.id });
  apiResponse(res, expense, "Expense updated successfully");
};

export const deleteExpense = async (req: Request, res: Response) => {
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) throw apiError(NOT_FOUND, "Expense not found");
  await clearAnalyticsCache();
  logger.info('Expense deleted', { expenseId: req.params.id });
  apiResponse(res, null, "Expense deleted successfully");
};
