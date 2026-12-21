import mongoose, { Document, Schema } from 'mongoose';

export const ATTENDANCE_STATUSES = ['present', 'absent', 'half-day', 'leave', 'pending'] as const;

interface Attendance extends Document {
    worker: mongoose.Types.ObjectId;
    date: Date; 
    timeIn?: Date;
    timeOut?: Date;
    status: (typeof ATTENDANCE_STATUSES)[number];
    notes?: string;
}

const AttendanceSchema: Schema = new Schema(
    {
        worker: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        date: { type: Date, required: true },
        timeIn: { type: Date },
        timeOut: { type: Date },
        status: {
            type: String,
            enum: ATTENDANCE_STATUSES,
            default: 'present'
        },
        notes: { type: String },
    },
    { timestamps: true }
);


AttendanceSchema.index({ worker: 1, date: 1 }, { unique: true });

const Attendance = mongoose.model<Attendance>('Attendance', AttendanceSchema);
export default Attendance;
