import mongoose from 'mongoose';
import config from '../config';

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(config.mongodb.uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000
  });
}
