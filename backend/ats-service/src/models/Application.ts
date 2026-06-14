import mongoose, { Schema } from 'mongoose';

const ApplicationSchema = new Schema({}, { strict: false, collection: 'applications' });

export const Application = mongoose.model('Application', ApplicationSchema);
