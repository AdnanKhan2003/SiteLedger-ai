import Expense from "../models/Expense";
import { apiError } from "../lib/respond";
import { clearAnalyticsCache } from "../lib/redis";
import { saveChanges } from "../lib/saveChanges";
import { withTotals } from "../lib/totals";
import logger from "../lib/logger";
import { NOT_FOUND } from "../constants/http";

type ExpenseFilters = { projectId?: unknown; category?: unknown; start?: unknown; end?: unknown };

export const createExpense = async (input: Record<string, unknown>) => {
  const expense = await Expense.create(withTotals(input, "price"));
  await clearAnalyticsCache();
  logger.info('Expense created', { expenseId: expense._id.toString() });
  return expense;
};

export const listExpenses = async ({ projectId, category, start, end }: ExpenseFilters) => {
  const query: Record<string, unknown> = {};
  if (projectId) query.project = projectId;
  if (category) query.category = category;
  if (start || end) {
    query.invoiceDate = {
      ...(start ? { $gte: new Date(start as string) } : {}),
      ...(end ? { $lte: new Date(end as string) } : {}),
    };
  }

  const expenses = await Expense.find(query)
    .populate("project", "name")
    .sort({ invoiceDate: -1 });
  logger.debug('Expenses fetched', { count: expenses.length });
  return expenses;
};

export const getExpense = async (id: string) => {
  const expense = await Expense.findById(id).populate("project", "name");
  if (!expense) throw apiError(NOT_FOUND, "Expense not found");
  logger.debug('Expense fetched by id', { expenseId: id });
  return expense;
};

export const updateExpense = async (id: string, changes: Record<string, unknown>) => {
  const expense = await Expense.findById(id);
  if (!expense) throw apiError(NOT_FOUND, "Expense not found");

  await saveChanges(expense, withTotals(changes, "price"));
  await clearAnalyticsCache();
  logger.info('Expense updated', { expenseId: id });
  return expense;
};

export const deleteExpense = async (id: string) => {
  const expense = await Expense.findByIdAndDelete(id);
  if (!expense) throw apiError(NOT_FOUND, "Expense not found");
  await clearAnalyticsCache();
  logger.info('Expense deleted', { expenseId: id });
};
