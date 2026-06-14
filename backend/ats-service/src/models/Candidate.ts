import mongoose, { Schema } from 'mongoose';

const CandidateSchema = new Schema({}, { strict: false, collection: 'candidates' });

export const Candidate = mongoose.model('Candidate', CandidateSchema);
