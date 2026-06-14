import mongoose, { Document, Schema } from 'mongoose';

export interface JobDocument extends Document {
  companyId: string;
  postedByRecruiterId?: string;
  title: string;
  description: string;
  requiredSkills: string[];
  experienceMin: number;
  experienceMax: number;
  isActive: boolean;
}

const jobSchema = new Schema<JobDocument>(
  {
    companyId: { type: String, required: true, index: true },
    postedByRecruiterId: { type: String, default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    requiredSkills: { type: [String], default: [] },
    experienceMin: { type: Number, default: 0 },
    experienceMax: { type: Number, default: 30 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Job = mongoose.model<JobDocument>('Job', jobSchema);
