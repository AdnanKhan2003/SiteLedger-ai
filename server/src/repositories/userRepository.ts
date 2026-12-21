import { Types } from 'mongoose';
import User from '../models/User';

type NewUser = Pick<User, 'name' | 'email' | 'passwordHash' | 'role' | 'status'> &
    Partial<Pick<User, 'phone' | 'specialty' | 'workerRole' | 'dailyRate' | 'photoUrl'>>;

export const findUserById = (id: string) => User.findById(id).select('-passwordHash');

export const findUserByEmail = (email: string) => User.findOne({ email });

export const emailExists = async (email: string) => Boolean(await User.exists({ email }));

export const createUser = (data: NewUser) => User.create(data);

type WorkerProfile = Partial<Pick<User, 'name' | 'phone' | 'role' | 'workerRole' | 'specialty' | 'dailyRate'>>;

export const listActiveWorkers = (ids?: Types.ObjectId[]) =>
    User.find({ role: 'worker', status: 'active', ...(ids && { _id: { $in: ids } }) })
        .select('-passwordHash')
        .sort({ name: 1 });

export const updateWorkerProfile = (id: string, profile: WorkerProfile) =>
    User.findByIdAndUpdate(id, profile, { new: true, runValidators: true }).select('-passwordHash');

export const deactivateUser = (id: string) => User.findByIdAndUpdate(id, { status: 'inactive' }, { new: true });

export const countActiveWorkers = () => User.countDocuments({ role: 'worker', status: 'active' });

export const listWorkerNames = () => User.find({ role: 'worker' }, 'name').lean();
