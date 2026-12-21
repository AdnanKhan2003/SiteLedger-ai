import mongoose, { Document, Schema } from 'mongoose';

interface Project extends Document {
    name: string;
    client: string;
    location: string;
    budget: number;
    startDate: Date;
    endDate?: Date;
    status: 'active' | 'completed' | 'on-hold';
    description?: string;
    workers: mongoose.Types.ObjectId[];
}

const ProjectSchema: Schema = new Schema(
    {
        name: { type: String, required: [true, 'Project name is required'], trim: true },
        client: { type: String, required: [true, 'Client name is required'], trim: true },
        location: { type: String, required: [true, 'Location is required'], trim: true },
        budget: {
            type: Number,
            required: [true, 'Budget is required'],
            validate: { validator: (value: number) => value > 0, message: 'Budget must be a positive number' },
        },
        startDate: { type: Date, required: [true, 'Start date is required'] },
        endDate: { type: Date },
        status: {
            type: String,
            enum: ['active', 'completed', 'on-hold'],
            default: 'active'
        },
        description: { type: String },
        workers: [{ type: Schema.Types.ObjectId, ref: 'User' }]
    },
    { timestamps: true }
);

const Project = mongoose.model<Project>('Project', ProjectSchema);
export default Project;
