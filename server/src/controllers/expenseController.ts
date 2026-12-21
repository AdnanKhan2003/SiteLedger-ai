import { Request, Response } from "express";
import * as expenseService from "../services/expenseService";
import { apiResponse } from "../lib/respond";
import { CREATED } from '../constants/http';

export const createExpense = async (req: Request, res: Response) => {
  apiResponse(res, await expenseService.createExpense(req.body), "Expense created successfully", CREATED);
};

export const getExpenses = async (req: Request, res: Response) => {
  apiResponse(res, await expenseService.listExpenses(req.query), "Expenses fetched successfully");
};

export const getExpenseById = async (req: Request<{ id: string }>, res: Response) => {
  apiResponse(res, await expenseService.getExpense(req.params.id));
};

export const updateExpense = async (req: Request<{ id: string }>, res: Response) => {
  apiResponse(res, await expenseService.updateExpense(req.params.id, req.body), "Expense updated successfully");
};

export const deleteExpense = async (req: Request<{ id: string }>, res: Response) => {
  await expenseService.deleteExpense(req.params.id);
  apiResponse(res, null, "Expense deleted successfully");
};
