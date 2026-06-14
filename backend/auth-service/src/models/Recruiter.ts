import mongoose, { Schema, Document } from 'mongoose';

export interface RecruiterDocument extends Document {
  recruiterAlias: string;
  name: string;
  email: string;
  companyId: string;
  teamId: string;
  teamName: string;
  title: string;
  about: string;
  passwordHash: string;
  isActive: boolean;
  isBlocked: boolean;
}

const recruiterSchema = new Schema<RecruiterDocument>(
  {
    recruiterAlias: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    companyId: { type: String, required: true, index: true },
    teamId: { type: String, default: '' },
    teamName: { type: String, default: '' },
    title: { type: String, default: '' },
    about: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    isBlocked: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const Recruiter = mongoose.model<RecruiterDocument>('Recruiter', recruiterSchema);
