import mongoose from 'mongoose';
import config from '../config';

export async function connectDB(): Promise<void> {
  await mongoose.connect(config.mongodb.uri);
  console.log('connect-service connected to MongoDB');
}
