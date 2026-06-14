import mongoose, { Schema, Document } from 'mongoose';

export interface CandidateDocument extends Document {
  globalAlias: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  isOpenToWork: boolean;
  trustScore: number;
  skills: string[];
  experienceYears: number;
  isActive: boolean;
  isBlocked: boolean;
}

const candidateSchema = new Schema<CandidateDocument>(
  {
    globalAlias: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true },
    isOpenToWork: { type: Boolean, default: true },
    trustScore: { type: Number, default: 0 },
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isBlocked: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const Candidate = mongoose.model<CandidateDocument>('Candidate', candidateSchema);
