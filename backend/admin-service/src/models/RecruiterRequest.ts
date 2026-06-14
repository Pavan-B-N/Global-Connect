import mongoose, { Document, Schema } from 'mongoose';

const requestDocSchema = new Schema({
  name: { type: String, required: true },
  originalName: { type: String, default: '' },
  filename: { type: String, required: true },
  mimetype: { type: String, default: '' },
  size: { type: Number, default: 0 },
  uploadedAt: { type: Date, default: Date.now },
});

export interface RecruiterRequestDocument extends Document {
  companyId: string;
  requestedName: string;
  requestedRole: string;
  department: string;
  justification: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  createdRecruiterId?: string;
  documents: any[];
}

const recruiterRequestSchema = new Schema<RecruiterRequestDocument>(
  {
    companyId: { type: String, required: true, index: true },
    requestedName: { type: String, required: true },
    requestedRole: { type: String, required: true },
    department: { type: String, required: true },
    justification: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    adminNotes: { type: String, default: '' },
    createdRecruiterId: { type: String, default: '' },
    documents: { type: [requestDocSchema] as any, default: [] },
  },
  { timestamps: true }
);

export const RecruiterRequest = mongoose.model<RecruiterRequestDocument>('RecruiterRequest', recruiterRequestSchema);
