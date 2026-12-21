import { Model } from "mongoose";
import Project from "../models/Project";
import User from "../models/User";
import Expense from "../models/Expense";
import Invoice, { REVENUE_STATUSES } from "../models/Invoice";
import { cached } from "../lib/redis";
import { startOfMonth } from "../lib/dates";

const CACHE_TTL_SECONDS = 600;

const sumBy = (model: Model<any>, match: Record<string, unknown>, groupBy: string | null) =>
  model.aggregate<{ _id: unknown; total: number }>([
    { $match: match },
    { $group: { _id: groupBy, total: { $sum: "$totalAmount" } } },
  ]);

export const getDashboardStats = () =>
  cached("dashboard:stats", CACHE_TTL_SECONDS, async () => {
    const monthStart = startOfMonth();
    const [totalProjects, activeWorkers, expenses, revenue, recentProjects] = await Promise.all([
      Project.countDocuments(),
      User.countDocuments({ role: "worker", status: "active" }),
      sumBy(Expense, { invoiceDate: { $gte: monthStart } }, null),
      sumBy(Invoice, { date: { $gte: monthStart }, status: { $in: REVENUE_STATUSES } }, null),
      Project.find().sort({ createdAt: -1 }).limit(3),
    ]);

    return {
      totalProjects,
      activeWorkers,
      monthlyRevenue: revenue[0]?.total || 0,
      monthlyExpenses: expenses[0]?.total || 0,
      recentProjects,
    };
  });

export const getCostBreakdown = (isMonthly: boolean) => {
  const key = isMonthly ? "analytics:costs:month" : "analytics:costs:alltime";

  return cached(key, CACHE_TTL_SECONDS, () =>
    sumBy(Expense, isMonthly ? { invoiceDate: { $gte: startOfMonth() } } : {}, "$category")
  );
};

export const getProjectProfitability = () =>
  cached("analytics:profitability", CACHE_TTL_SECONDS, async () => {
    const withProject = { project: { $exists: true, $ne: null } };
    const [projects, revenue, costs] = await Promise.all([
      Project.find({}, "name _id status"),
      sumBy(Invoice, { ...withProject, status: { $in: REVENUE_STATUSES } }, "$project"),
      sumBy(Expense, withProject, "$project"),
    ]);

    const toMap = (rows: { _id: unknown; total: number }[]) =>
      new Map(rows.map((row) => [String(row._id), row.total]));
    const revenueMap = toMap(revenue);
    const costMap = toMap(costs);

    return projects
      .map((p) => {
        const id = p._id.toString();
        const projectRevenue = revenueMap.get(id) || 0;
        const cost = costMap.get(id) || 0;
        return {
          id,
          name: p.name,
          status: p.status,
          revenue: projectRevenue,
          cost,
          profit: projectRevenue - cost,
          margin: projectRevenue > 0 ? ((projectRevenue - cost) / projectRevenue) * 100 : 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  });
