import mongoose from 'mongoose';
import logger from '../lib/logger';
import { MONGODB_URI } from '../constants/env';

const connectDB = async (): Promise<void> => {
    try {
        const conn = await mongoose.connect(MONGODB_URI);
        logger.info(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error: any) {
        logger.error(`MongoDB connection error: ${error.message}`);
        process.exit(1);
    }
};

export default connectDB;
