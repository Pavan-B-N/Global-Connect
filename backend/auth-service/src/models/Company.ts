import mongoose, { Schema, Document } from 'mongoose';

export interface CompanyDocument extends Document {
  companyAlias: string;
  name: string;
  industry: string;
  domain: string;
  passwordHash: string;
  isPasswordReset: boolean;
  isVerified: boolean;
  isBlocked: boolean;
}

const companySchema = new Schema<CompanyDocument>(
  {
    companyAlias: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    industry: { type: String, required: true },
    domain: { type: String, default: '', index: true },
    passwordHash: { type: String, required: true },
    isPasswordReset: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: true },
    isBlocked: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export const Company = mongoose.model<CompanyDocument>('Company', companySchema);
