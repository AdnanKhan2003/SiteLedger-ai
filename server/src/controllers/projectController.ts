import { Request, Response } from "express";
import Project from "../models/Project";
import { apiError, apiResponse } from "../lib/respond";
import { clearAnalyticsCache } from "../lib/redis";
import logger from "../lib/logger";

export const getProjects = async (req: Request, res: Response) => {
  const user = (req as any).user;
  let query = {};

  if (user.role === "worker") {
    query = { workers: user.id };
  }

  const projects = await Project.find(query)
    .sort({ createdAt: -1 })
    .populate("workers", "name workerRole specialty photoUrl");
  logger.debug('Projects fetched', { role: user.role, count: projects.length });
  apiResponse(res, projects, "Projects fetched successfully");
};

export const createProject = async (req: Request, res: Response) => {
  const { name, client, location, budget, startDate, workers } = req.body;

  if (!name || name.trim().length === 0) {
    throw apiError(400, "Project name is required");
  }
  if (!client || client.trim().length === 0) {
    throw apiError(400, "Client name is required");
  }
  if (!location || location.trim().length === 0) {
    throw apiError(400, "Location is required");
  }
  if (!budget || isNaN(Number(budget)) || Number(budget) <= 0) {
    throw apiError(400, "Budget must be a positive number");
  }
  if (!startDate) {
    throw apiError(400, "Start date is required");
  }

  if (workers && Array.isArray(workers)) {
    const mongoose = require("mongoose");
    for (const wId of workers) {
      if (!mongoose.Types.ObjectId.isValid(wId)) {
        throw apiError(400, "Invalid worker ID provided");
      }
    }
  }

  const project = new Project(req.body);
  const saved = await project.save();
  await clearAnalyticsCache();
  logger.info('Project created', { projectId: saved._id.toString(), name: saved.name });
  apiResponse(res, saved, "Project created successfully", 201);
};

export const getProjectById = async (req: Request, res: Response) => {
  const project = await Project.findById(req.params.id).populate(
    "workers",
    "name workerRole specialty photoUrl",
  );
  if (!project) throw apiError(404, "Project not found");
  logger.debug('Project fetched by id', { projectId: req.params.id });
  apiResponse(res, project);
};

export const updateProject = async (req: Request, res: Response) => {
  const { name, client, location, budget, workers } = req.body;

  if (name !== undefined && name.trim().length === 0) {
    throw apiError(400, "Project name cannot be empty");
  }
  if (client !== undefined && client.trim().length === 0) {
    throw apiError(400, "Client name cannot be empty");
  }
  if (location !== undefined && location.trim().length === 0) {
    throw apiError(400, "Location cannot be empty");
  }
  if (
    budget !== undefined &&
    (isNaN(Number(budget)) || Number(budget) <= 0)
  ) {
    throw apiError(400, "Budget must be a positive number");
  }

  if (workers && Array.isArray(workers)) {
    const mongoose = require("mongoose");
    for (const wId of workers) {
      if (!mongoose.Types.ObjectId.isValid(wId)) {
        throw apiError(400, "Invalid worker ID provided");
      }
    }
  }

  const project = await Project.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
  });
  if (!project) {
    throw apiError(404, "Project not found");
  }
  await clearAnalyticsCache();
  logger.info('Project updated', { projectId: req.params.id });
  apiResponse(res, project, "Project updated successfully");
};

export const deleteProject = async (req: Request, res: Response) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) throw apiError(404, "Project not found");
  await clearAnalyticsCache();
  logger.info('Project deleted', { projectId: req.params.id });
  apiResponse(res, null, "Project deleted successfully");
};
