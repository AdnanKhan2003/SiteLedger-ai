import Project from '../models/Project';
import { saveChanges } from '../lib/saveChanges';

type Changes = Record<string, unknown>;
type Visibility = { workerId?: string };

const WORKER_FIELDS = 'name workerRole specialty photoUrl';

const visibleTo = ({ workerId }: Visibility) => (workerId ? { workers: workerId } : {});

export const listProjects = (visibility: Visibility) =>
    Project.find(visibleTo(visibility)).sort({ createdAt: -1 }).populate('workers', WORKER_FIELDS);

export const findProject = (id: string, visibility: Visibility) =>
    Project.findOne({ _id: id, ...visibleTo(visibility) }).populate('workers', WORKER_FIELDS);

export const findProjectForUpdate = (id: string) => Project.findById(id);

export const createProject = (data: Changes) => Project.create(data);

export const updateProject = (project: Project, changes: Changes) => saveChanges(project, changes);

export const deleteProject = (id: string) => Project.findByIdAndDelete(id);

export const listCoworkerIds = async (workerId: string) =>
    (await Project.find({ workers: workerId }, 'workers')).flatMap((project) => project.workers);

export const removeWorkerFromProjects = (workerId: string) =>
    Project.updateMany({ workers: workerId }, { $pull: { workers: workerId } });

export const countProjects = () => Project.countDocuments();

export const listRecentProjects = (limit: number) => Project.find().sort({ createdAt: -1 }).limit(limit);

export const listProjectStatuses = () => Project.find({}, 'name _id status');

export const listProjectWorkers = () => Project.find({}, 'name workers').lean();

export const listProjectNamesForWorker = (workerId: string) => Project.find({ workers: workerId }, 'name').lean();
