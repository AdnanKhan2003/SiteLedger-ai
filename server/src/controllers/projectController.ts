import { Request, Response } from "express";
import * as projectService from "../services/projectService";
import { apiResponse } from "../lib/respond";
import { requestBody } from "../lib/validate";
import { authUser } from "../middleware/auth";
import { CREATED } from '../constants/http';

export const getProjects = async (req: Request, res: Response) => {
  apiResponse(res, await projectService.listProjects(authUser(req)), "Projects fetched successfully");
};

export const createProject = async (req: Request, res: Response) => {
  apiResponse(res, await projectService.createProject(requestBody(req.body)), "Project created successfully", CREATED);
};

export const getProjectById = async (req: Request<{ id: string }>, res: Response) => {
  apiResponse(res, await projectService.getProject(authUser(req), req.params.id));
};

export const updateProject = async (req: Request<{ id: string }>, res: Response) => {
  apiResponse(res, await projectService.updateProject(req.params.id, requestBody(req.body)), "Project updated successfully");
};

export const deleteProject = async (req: Request<{ id: string }>, res: Response) => {
  await projectService.deleteProject(req.params.id);
  apiResponse(res, null, "Project deleted successfully");
};
