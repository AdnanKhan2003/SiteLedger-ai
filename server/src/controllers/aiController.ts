import { Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Project from '../models/Project';
import User from '../models/User';
import Attendance from '../models/Attendance';
import Expense from '../models/Expense';
import Invoice, { REVENUE_STATUSES } from '../models/Invoice';
import { apiResponse } from '../lib/respond';
import { startOfMonth } from '../lib/dates';
import logger from '../lib/logger';
import { GEMINI_API_KEY } from '../constants/env';
import { authUser } from '../middleware/auth';
import { TOO_MANY_REQUESTS } from '../constants/http';

const model = new GoogleGenerativeAI(GEMINI_API_KEY).getGenerativeModel({ model: 'gemini-2.5-flash' });

const sum = (rows: { totalAmount: number }[]) => rows.reduce((total, row) => total + row.totalAmount, 0);

const adminStats = async () => {
    const [projects, workers, expenses, invoices, leaveRows] = await Promise.all([
        Project.find({}, 'name workers').lean(),
        User.find({ role: 'worker' }, 'name').lean(),
        Expense.find({}, 'totalAmount invoiceDate project').lean(),
        Invoice.find({ status: { $in: REVENUE_STATUSES } }, 'totalAmount date project').lean(),
        Attendance.aggregate<{ _id: unknown; leaves: number }>([
            { $match: { status: { $in: ['leave', 'absent'] } } },
            { $group: { _id: '$worker', leaves: { $sum: 1 } } },
        ]),
    ]);

    const leavesByWorker = new Map(leaveRows.map((row) => [String(row._id), row.leaves]));
    const withLeaves = (list: { _id: unknown; name: string }[]) =>
        list.map((w) => ({ name: w.name, leaves: leavesByWorker.get(String(w._id)) || 0 }));

    const monthStart = startOfMonth();
    const monthlyRevenue = sum(invoices.filter((inv) => inv.date >= monthStart));
    const monthlyExpense = sum(expenses.filter((exp) => exp.invoiceDate >= monthStart));
    const totalRevenue = sum(invoices);
    const totalExpense = sum(expenses);

    const projectStats = projects.map((project) => {
        const pid = String(project._id);
        const workerIds = new Set(project.workers.map(String));
        const expense = sum(expenses.filter((e) => String(e.project) === pid));
        const revenue = sum(invoices.filter((i) => String(i.project) === pid));
        const projectWorkers = workers.filter((w) => workerIds.has(String(w._id)));

        return {
            name: project.name,
            workerCount: projectWorkers.length,
            profit: revenue - expense,
            expense,
            workerLeaves: withLeaves(projectWorkers).filter((w) => w.leaves > 0),
        };
    });

    return {
        role: 'admin',
        totalProjects: projects.length,
        totalWorkers: workers.length,
        monthlyStats: { revenue: monthlyRevenue, expense: monthlyExpense, profit: monthlyRevenue - monthlyExpense },
        lifetimeStats: { revenue: totalRevenue, expense: totalExpense, profit: totalRevenue - totalExpense },
        projectStats,
        globalLeaves: withLeaves(workers).sort((a, b) => b.leaves - a.leaves).slice(0, 5),
    };
};

const workerStats = async (user: User) => {
    const [myProjects, myAttendance] = await Promise.all([
        Project.find({ workers: user._id }, 'name').lean(),
        Attendance.find({ worker: user._id }, 'status').lean(),
    ]);

    const daysPresent = myAttendance.filter((a) => a.status === 'present').length;
    const daysAbsent = myAttendance.filter((a) => a.status === 'absent' || a.status === 'leave').length;
    const dailyRate = user.dailyRate || 0;

    return {
        role: 'worker',
        workerName: user.name,
        projectsInvolved: myProjects.map((p) => p.name),
        daysPresent,
        daysAbsent,
        dailyRate,
        estimatedWages: daysPresent * dailyRate,
    };
};

const generateInsights = async (promptData: Record<string, unknown>) => {
    if (!GEMINI_API_KEY) return 'AI insights are not configured on this server. Please check the data below.';

    try {
        const prompt = `
        You are a strategic analyst for a construction management platform called SiteLedger.
        Analyze the following JSON data and provide a concise, professional executive summary.

        Data: ${JSON.stringify(promptData)}

        Guidelines:
        - If Admin: Focus on financial health (Profit/Loss), project performance, and highlight any workers with excessive leaves.
        - If Worker: Focus on their attendance reliability and estimated earnings.
        - Use a professional, encouraging but objective tone.
        - Format the output in Markdown (use bullet points, bold text for key figures).
        - Keep it under 200 words.
        `;

        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (geminiError: unknown) {
        logger.error('Gemini API Error', { error: String(geminiError) });

        const err = geminiError as any;
        if (
            err?.status === TOO_MANY_REQUESTS ||
            err?.message?.toLowerCase().includes('quota') ||
            err?.message?.toLowerCase().includes('limit') ||
            String(geminiError).toLowerCase().includes('quota')
        ) {
            return '⚠️ **Daily Usage Limit Reached**\n\nThe insights feature has reached its daily free usage limit. Please check back tomorrow for fresh insights!\n\n_In the meantime, you can view your raw data stats below._';
        }
        return 'Strategic insights are temporarily unavailable. Please check the data below.';
    }
};

export const getAIInsights = async (req: Request, res: Response) => {
    const user = authUser(req);
    const data = user.role === 'admin' ? await adminStats() : await workerStats(user);
    const insights = await generateInsights(data);

    logger.info('AI insights generated', { role: user.role, userId: String(user._id) });
    apiResponse(res, { insights, data }, 'AI insights generated successfully');
};
