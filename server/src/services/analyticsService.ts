import * as projectRepository from "../repositories/projectRepository";
import * as userRepository from "../repositories/userRepository";
import * as expenseRepository from "../repositories/expenseRepository";
import * as invoiceRepository from "../repositories/invoiceRepository";
import { AmountTotal } from "../repositories/sumTotalAmount";
import { cached } from "../lib/redis";
import { startOfMonth } from "../lib/dates";

const CACHE_TTL_SECONDS = 600;
const RECENT_PROJECT_COUNT = 3;

const toMap = (rows: AmountTotal[]) => new Map(rows.map((row) => [String(row._id), row.total]));

export const getDashboardStats = () =>
  cached("dashboard:stats", CACHE_TTL_SECONDS, async () => {
    const since = startOfMonth();
    const [totalProjects, activeWorkers, expenses, revenue, recentProjects] = await Promise.all([
      projectRepository.countProjects(),
      userRepository.countActiveWorkers(),
      expenseRepository.sumExpenses({ since }),
      invoiceRepository.sumRevenue({ since }),
      projectRepository.listRecentProjects(RECENT_PROJECT_COUNT),
    ]);

    return {
      totalProjects,
      activeWorkers,
      monthlyRevenue: revenue[0]?.total || 0,
      monthlyExpenses: expenses[0]?.total || 0,
      recentProjects,
    };
  });

export const getCostBreakdown = (isMonthly: boolean) =>
  cached(isMonthly ? "analytics:costs:month" : "analytics:costs:alltime", CACHE_TTL_SECONDS, () =>
    expenseRepository.sumExpenses({ since: isMonthly ? startOfMonth() : undefined, groupBy: "category" })
  );

export const getProjectProfitability = () =>
  cached("analytics:profitability", CACHE_TTL_SECONDS, async () => {
    const [projects, revenue, costs] = await Promise.all([
      projectRepository.listProjectStatuses(),
      invoiceRepository.sumRevenue({ groupBy: "project" }),
      expenseRepository.sumExpenses({ groupBy: "project" }),
    ]);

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
