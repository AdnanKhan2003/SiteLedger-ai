import mongoose, { Schema, Document } from 'mongoose';

export const USER_ROLES = ['admin', 'worker'] as const;

interface User extends Document {
    name: string;
    email: string;
    passwordHash: string;
    role: (typeof USER_ROLES)[number];

    
    phone?: string;
    workerRole?: string;      
    specialty?: string;
    dailyRate?: number;
    photoUrl?: string;
    status?: 'active' | 'inactive';

    createdAt: Date;
}

const UserSchema: Schema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, default: 'worker' },

    
    phone: { type: String },
    workerRole: { type: String },
    specialty: { type: String },
    dailyRate: { type: Number },
    photoUrl: { type: String },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },

    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model<User>('User', UserSchema);
export default User;
