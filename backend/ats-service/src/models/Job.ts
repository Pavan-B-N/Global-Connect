import mongoose, { Schema } from 'mongoose';

const JobSchema = new Schema({}, { strict: false, collection: 'jobs' });

export const Job = mongoose.model('Job', JobSchema);
