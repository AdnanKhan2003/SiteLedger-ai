import * as expenseRepository from "../repositories/expenseRepository";
import { ExpenseFilters } from "../repositories/expenseRepository";
import { domainError } from "../lib/errors";
import { clearAnalyticsCache } from "../lib/redis";
import { withTotals } from "../lib/totals";
import logger from "../lib/logger";

type ExpenseInput = Record<string, unknown>;

export const createExpense = async (input: ExpenseInput) => {
  const expense = await expenseRepository.createExpense(withTotals(input, "price"));
  await clearAnalyticsCache();
  logger.info('Expense created', { expenseId: expense._id.toString() });
  return expense;
};

export const listExpenses = async (filters: ExpenseFilters) => {
  const expenses = await expenseRepository.listExpenses(filters);
  logger.debug('Expenses fetched', { count: expenses.length });
  return expenses;
};

export const getExpense = async (id: string) => {
  const expense = await expenseRepository.findExpenseById(id);
  if (!expense) throw domainError("not_found", "Expense not found");
  logger.debug('Expense fetched by id', { expenseId: id });
  return expense;
};

export const updateExpense = async (id: string, changes: ExpenseInput) => {
  const expense = await expenseRepository.findExpenseForUpdate(id);
  if (!expense) throw domainError("not_found", "Expense not found");

  await expenseRepository.updateExpense(expense, withTotals(changes, "price"));
  await clearAnalyticsCache();
  logger.info('Expense updated', { expenseId: id });
  return expense;
};

export const deleteExpense = async (id: string) => {
  const expense = await expenseRepository.deleteExpense(id);
  if (!expense) throw domainError("not_found", "Expense not found");
  await clearAnalyticsCache();
  logger.info('Expense deleted', { expenseId: id });
};
