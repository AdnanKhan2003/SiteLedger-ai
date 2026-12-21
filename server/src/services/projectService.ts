import User from "../models/User";
import * as projectRepository from "../repositories/projectRepository";
import * as expenseRepository from "../repositories/expenseRepository";
import * as invoiceRepository from "../repositories/invoiceRepository";
import { domainError } from "../lib/errors";
import { clearAnalyticsCache } from "../lib/redis";
import logger from "../lib/logger";

type ProjectInput = Record<string, unknown>;

const visibilityFor = (user: User) => (user.role === "worker" ? { workerId: String(user._id) } : {});

export const listProjects = async (user: User) => {
  const projects = await projectRepository.listProjects(visibilityFor(user));
  logger.debug('Projects fetched', { count: projects.length });
  return projects;
};

export const getProject = async (user: User, id: string) => {
  const project = await projectRepository.findProject(id, visibilityFor(user));
  if (!project) throw domainError("not_found", "Project not found");
  logger.debug('Project fetched by id', { projectId: id });
  return project;
};

export const createProject = async (input: ProjectInput) => {
  const project = await projectRepository.createProject(input);
  await clearAnalyticsCache();
  logger.info('Project created', { projectId: project._id.toString(), name: project.name });
  return project;
};

export const updateProject = async (id: string, changes: ProjectInput) => {
  const project = await projectRepository.findProjectForUpdate(id);
  if (!project) throw domainError("not_found", "Project not found");

  await projectRepository.updateProject(project, changes);
  await clearAnalyticsCache();
  logger.info('Project updated', { projectId: id });
  return project;
};

export const deleteProject = async (id: string) => {
  const project = await projectRepository.deleteProject(id);
  if (!project) throw domainError("not_found", "Project not found");

  await Promise.all([expenseRepository.unlinkProject(id), invoiceRepository.unlinkProject(id)]);
  await clearAnalyticsCache();
  logger.info('Project deleted', { projectId: id });
};
