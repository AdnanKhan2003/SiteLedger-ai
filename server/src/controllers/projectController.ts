import { Request, Response } from "express";
import Project from "../models/Project";
import Expense from "../models/Expense";
import Invoice from "../models/Invoice";
import { apiError, apiResponse } from "../lib/respond";
import { clearAnalyticsCache } from "../lib/redis";
import { saveChanges } from "../lib/saveChanges";
import logger from "../lib/logger";
import { authUser } from "../middleware/auth";
import { CREATED, NOT_FOUND } from '../constants/http';

const WORKER_FIELDS = "name workerRole specialty photoUrl";

const visibleTo = (req: Request) => {
  const user = authUser(req);
  return user.role === "worker" ? { workers: user._id } : {};
};

export const getProjects = async (req: Request, res: Response) => {
  const projects = await Project.find(visibleTo(req))
    .sort({ createdAt: -1 })
    .populate("workers", WORKER_FIELDS);
  logger.debug('Projects fetched', { count: projects.length });
  apiResponse(res, projects, "Projects fetched successfully");
};

export const createProject = async (req: Request, res: Response) => {
  const saved = await Project.create(req.body);
  await clearAnalyticsCache();
  logger.info('Project created', { projectId: saved._id.toString(), name: saved.name });
  apiResponse(res, saved, "Project created successfully", CREATED);
};

export const getProjectById = async (req: Request, res: Response) => {
  const project = await Project.findOne({ _id: req.params.id, ...visibleTo(req) }).populate("workers", WORKER_FIELDS);
  if (!project) throw apiError(NOT_FOUND, "Project not found");
  logger.debug('Project fetched by id', { projectId: req.params.id });
  apiResponse(res, project);
};

export const updateProject = async (req: Request, res: Response) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw apiError(NOT_FOUND, "Project not found");

  await saveChanges(project, req.body);
  await clearAnalyticsCache();
  logger.info('Project updated', { projectId: req.params.id });
  apiResponse(res, project, "Project updated successfully");
};

export const deleteProject = async (req: Request, res: Response) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) throw apiError(NOT_FOUND, "Project not found");

  await Promise.all([
    Expense.updateMany({ project: project._id }, { $unset: { project: 1 } }),
    Invoice.updateMany({ project: project._id }, { $unset: { project: 1 } }),
  ]);
  await clearAnalyticsCache();
  logger.info('Project deleted', { projectId: req.params.id });
  apiResponse(res, null, "Project deleted successfully");
};
