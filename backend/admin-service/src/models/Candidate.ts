import mongoose, { Document, Schema } from 'mongoose';

export interface CandidateDocument extends Document {
  globalAlias: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  headline?: string;
  skills: string[];
  experienceYears: number;
  isOpenToWork: boolean;
  trustScore: number;
  isActive: boolean;
  isBlocked: boolean;
}

const candidateSchema = new Schema<CandidateDocument>(
  {
    globalAlias: { type: String, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    headline: { type: String, default: '' },
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0 },
    isOpenToWork: { type: Boolean, default: true },
    trustScore: { type: Number, default: 50 },
    isActive: { type: Boolean, default: true },
    isBlocked: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const Candidate = mongoose.model<CandidateDocument>('Candidate', candidateSchema);
