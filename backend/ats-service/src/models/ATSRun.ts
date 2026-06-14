import mongoose, { Schema, Document } from 'mongoose';

export interface IATSRun extends Document {
  jobId: mongoose.Types.ObjectId;
  triggeredBy: string;
  status: 'running' | 'completed' | 'failed';
  totalApplications: number;
  processed: number;
  shortlisted: number;
  rejected: number;
  results: {
    applicationId: mongoose.Types.ObjectId;
    candidateId: string;
    candidateName: string;
    overallScore: number;
    breakdown: {
      skills: number;
      experience: number;
      education: number;
      projects: number;
      connects: number;
    };
    decision: 'shortlisted' | 'rejected';
    processedAt: Date;
  }[];
  startedAt: Date;
  completedAt?: Date;
}

const ATSRunSchema = new Schema<IATSRun>({
  jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  triggeredBy: { type: String, required: true },
  status: { type: String, enum: ['running', 'completed', 'failed'], default: 'running' },
  totalApplications: { type: Number, default: 0 },
  processed: { type: Number, default: 0 },
  shortlisted: { type: Number, default: 0 },
  rejected: { type: Number, default: 0 },
  results: [{
    applicationId: { type: Schema.Types.ObjectId },
    candidateId: { type: String },
    candidateName: { type: String },
    overallScore: { type: Number },
    breakdown: {
      skills: { type: Number },
      experience: { type: Number },
      education: { type: Number },
      projects: { type: Number },
      connects: { type: Number },
    },
    decision: { type: String, enum: ['shortlisted', 'rejected'] },
    processedAt: { type: Date },
  }],
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
}, { timestamps: true });

export const ATSRun = mongoose.model<IATSRun>('ATSRun', ATSRunSchema);
