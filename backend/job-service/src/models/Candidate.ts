import mongoose, { Document, Schema } from 'mongoose';

export interface CandidateDocument extends Document {
  skills: string[];
  experienceYears: number;
}

const candidateSchema = new Schema<CandidateDocument>(
  {
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0 }
  },
  { timestamps: false, strict: false }
);

export const Candidate = mongoose.model<CandidateDocument>('Candidate', candidateSchema);
