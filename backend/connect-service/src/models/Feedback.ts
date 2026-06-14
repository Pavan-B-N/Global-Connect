import mongoose, { Document, Schema } from 'mongoose';

const connectSectionSchema = new Schema({
  title: { type: String, required: true },
  body: { type: String, default: '' },
}, { _id: true });

export interface FeedbackDocument extends Document {
  companyId: string;
  fromEmployeeId: string;
  fromName: string;
  toEmployeeId: string;
  toName: string;
  rating: number;
  comment: string;
  period: string;
  type: string;
  /* Connects flow fields */
  status: 'draft' | 'submitted' | 'reviewed';
  initiatedBy: 'candidate' | 'manager';
  candidateAlias: string;
  managerComment: string;
  /* Structured connect sections */
  reflectPast: any[];
  reflectSetbacks: string;
  planFuture: any[];
  planActions: string;
  reflectionPeriod: string;
}

const feedbackSchema = new Schema<FeedbackDocument>(
  {
    companyId: { type: String, default: '', index: true },
    fromEmployeeId: { type: String, default: '', index: true },
    fromName: { type: String, default: '' },
    toEmployeeId: { type: String, default: '', index: true },
    toName: { type: String, default: '' },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    comment: { type: String, default: '' },
    period: { type: String, default: '' },
    type: { type: String, default: 'performance' },
    status: { type: String, enum: ['draft', 'submitted', 'reviewed'], default: 'submitted' },
    initiatedBy: { type: String, enum: ['candidate', 'manager'], default: 'manager' },
    candidateAlias: { type: String, default: '', index: true },
    managerComment: { type: String, default: '' },
    /* Structured connect data */
    reflectPast: { type: [connectSectionSchema] as any, default: [] },
    reflectSetbacks: { type: String, default: '' },
    planFuture: { type: [connectSectionSchema] as any, default: [] },
    planActions: { type: String, default: '' },
    reflectionPeriod: { type: String, default: '' },
  },
  { timestamps: true }
);

feedbackSchema.index({ companyId: 1, toEmployeeId: 1 });
feedbackSchema.index({ companyId: 1, fromEmployeeId: 1 });
feedbackSchema.index({ candidateAlias: 1, status: 1 });

export const Feedback = mongoose.model<FeedbackDocument>('Feedback', feedbackSchema);
