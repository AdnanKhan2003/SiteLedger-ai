import Expense from '../models/Expense';
import { saveChanges } from '../lib/saveChanges';

type Changes = Record<string, unknown>;

export type ExpenseFilters = { projectId?: string; category?: string; start?: Date; end?: Date };

export const createExpense = (data: Changes) => Expense.create(data);

export const listExpenses = ({ projectId, category, start, end }: ExpenseFilters) =>
    Expense.find({
        ...(projectId && { project: projectId }),
        ...(category && { category }),
        ...((start || end) && { invoiceDate: { ...(start && { $gte: start }), ...(end && { $lte: end }) } }),
    })
        .populate('project', 'name')
        .sort({ invoiceDate: -1 });

export const findExpenseById = (id: string) => Expense.findById(id).populate('project', 'name');

export const findExpenseForUpdate = (id: string) => Expense.findById(id);

export const updateExpense = (expense: Expense, changes: Changes) => saveChanges(expense, changes);

export const deleteExpense = (id: string) => Expense.findByIdAndDelete(id);

export const unlinkProject = (projectId: string) => Expense.updateMany({ project: projectId }, { $unset: { project: 1 } });
