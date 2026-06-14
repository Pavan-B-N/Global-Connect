import mongoose, { Document, Schema } from 'mongoose';

export interface JobDocument extends Document {
  companyId: string;
  companyName: string;
  postedByRecruiterId: string;
  recruiterName: string;
  recruiterTitle: string;
  recruiterTeamName: string;
  recruiterDepartment: string;
  recruiterAbout: string;
  title: string;
  description: string;
  location: string;
  branchId: string;
  branchName: string;
  jobType: string;
  salaryMin: number;
  salaryMax: number;
  salaryCurrency: string;
  requiredSkills: string[];
  experienceMin: number;
  experienceMax: number;
  status: string;
  isActive: boolean;
}

const jobSchema = new Schema<JobDocument>(
  {
    companyId: { type: String, required: true, index: true },
    companyName: { type: String, default: '' },
    postedByRecruiterId: { type: String, required: true },
    recruiterName: { type: String, default: '' },
    recruiterTitle: { type: String, default: '' },
    recruiterTeamName: { type: String, default: '' },
    recruiterDepartment: { type: String, default: '' },
    recruiterAbout: { type: String, default: '' },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    location: { type: String, default: '' },
    branchId: { type: String, default: '' },
    branchName: { type: String, default: '' },
    jobType: { type: String, enum: ['full-time', 'part-time', 'contract', 'internship', 'remote'], default: 'full-time' },
    salaryMin: { type: Number, default: 0 },
    salaryMax: { type: Number, default: 0 },
    salaryCurrency: { type: String, default: 'USD' },
    requiredSkills: { type: [String], default: [] },
    experienceMin: { type: Number, default: 0 },
    experienceMax: { type: Number, default: 30 },
    status: { type: String, enum: ['active', 'closed'], default: 'active', index: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

jobSchema.index({ companyId: 1, status: 1 });
jobSchema.index({ status: 1, isActive: 1 });

export const Job = mongoose.model<JobDocument>('Job', jobSchema);
