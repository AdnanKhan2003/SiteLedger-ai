import { Request, Response } from "express";
import * as expenseService from "../services/expenseService";
import { apiResponse } from "../lib/respond";
import { optionalDate, optionalString, requestBody } from "../lib/validate";
import { CREATED } from '../constants/http';

export const createExpense = async (req: Request, res: Response) => {
  apiResponse(res, await expenseService.createExpense(requestBody(req.body)), "Expense created successfully", CREATED);
};

export const getExpenses = async (req: Request, res: Response) => {
  const expenses = await expenseService.listExpenses({
    projectId: optionalString(req.query.projectId, "Project ID"),
    category: optionalString(req.query.category, "Category"),
    start: optionalDate(req.query.start, "Start date"),
    end: optionalDate(req.query.end, "End date"),
  });
  apiResponse(res, expenses, "Expenses fetched successfully");
};

export const getExpenseById = async (req: Request<{ id: string }>, res: Response) => {
  apiResponse(res, await expenseService.getExpense(req.params.id));
};

export const updateExpense = async (req: Request<{ id: string }>, res: Response) => {
  apiResponse(res, await expenseService.updateExpense(req.params.id, requestBody(req.body)), "Expense updated successfully");
};

export const deleteExpense = async (req: Request<{ id: string }>, res: Response) => {
  await expenseService.deleteExpense(req.params.id);
  apiResponse(res, null, "Expense deleted successfully");
};
