import mongoose, { Document, Schema } from 'mongoose';

export interface ApplicationDocument extends Document {
  jobId: mongoose.Types.ObjectId;
  candidateId: string;
  resumeScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  status: 'submitted' | 'shortlisted' | 'interviewing' | 'rejected' | 'closed';
}

const applicationSchema = new Schema<ApplicationDocument>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    candidateId: { type: String, required: true, index: true },
    resumeScore: { type: Number, required: true },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['submitted', 'shortlisted', 'interviewing', 'rejected', 'closed'],
      default: 'submitted'
    }
  },
  { timestamps: true }
);

applicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });

export const Application = mongoose.model<ApplicationDocument>('Application', applicationSchema);
