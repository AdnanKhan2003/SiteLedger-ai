import Attendance from '../models/Attendance';

type NewAttendance = Pick<Attendance, 'date' | 'status' | 'timeIn' | 'notes'> & { worker: string };

export const findAttendanceForDay = (workerId: string, date: Date) => Attendance.findOne({ worker: workerId, date });

export const createAttendance = (data: NewAttendance) => Attendance.create(data);

export const saveAttendance = (record: Attendance) => record.save();

export const listAttendance = ({ workerId, date }: { workerId?: string; date?: Date }) =>
    Attendance.find({ ...(workerId && { worker: workerId }), ...(date && { date }) }).populate('worker', 'name workerRole');
