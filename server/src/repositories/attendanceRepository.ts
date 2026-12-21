import Attendance from '../models/Attendance';

type NewAttendance = Pick<Attendance, 'date' | 'status' | 'timeIn' | 'notes'> & { worker: string };

export const findAttendanceForDay = (workerId: string, date: Date) => Attendance.findOne({ worker: workerId, date });

export const createAttendance = (data: NewAttendance) => Attendance.create(data);

export const saveAttendance = (record: Attendance) => record.save();

export const listAttendance = ({ workerId, date }: { workerId?: string; date?: Date }) =>
    Attendance.find({ ...(workerId && { worker: workerId }), ...(date && { date }) }).populate('worker', 'name workerRole');

export const countLeavesByWorker = () =>
    Attendance.aggregate<{ _id: unknown; leaves: number }>([
        { $match: { status: { $in: ['leave', 'absent'] } } },
        { $group: { _id: '$worker', leaves: { $sum: 1 } } },
    ]);

export const listStatusesForWorker = (workerId: string) => Attendance.find({ worker: workerId }, 'status').lean();
