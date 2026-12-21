import User from '../models/User';

type NewUser = Pick<User, 'name' | 'email' | 'passwordHash' | 'role' | 'status'> &
    Partial<Pick<User, 'phone' | 'specialty' | 'workerRole' | 'dailyRate' | 'photoUrl'>>;

export const findUserById = (id: string) => User.findById(id).select('-passwordHash');

export const findUserByEmail = (email: string) => User.findOne({ email });

export const emailExists = async (email: string) => Boolean(await User.exists({ email }));

export const createUser = (data: NewUser) => User.create(data);
