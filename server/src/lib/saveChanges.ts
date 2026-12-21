import { Document } from 'mongoose';

export const saveChanges = <T extends Document>(doc: T, body: Record<string, unknown>) => {
    const { _id, __v, createdAt, updatedAt, ...changes } = body;
    doc.set(changes);
    return doc.save();
};
