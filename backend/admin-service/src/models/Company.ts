import mongoose, { Document, Schema } from 'mongoose';

const addressSchema = new Schema({
  street: { type: String, default: '' },
  city: { type: String, default: '' },
  state: { type: String, default: '' },
  country: { type: String, default: '' },
  zipCode: { type: String, default: '' },
}, { _id: false });

const photoSchema = new Schema({
  originalName: { type: String, default: '' },
  filename: { type: String, required: true },
  mimetype: { type: String, default: '' },
  size: { type: Number, default: 0 },
  caption: { type: String, default: '' },
  uploadedAt: { type: Date, default: Date.now },
});

const branchSchema = new Schema({
  name: { type: String, required: true },
  address: { type: addressSchema, default: () => ({}) },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  isPrimary: { type: Boolean, default: false },
  photos: { type: [photoSchema] as any, default: [] },
});

const documentSchema = new Schema({
  name: { type: String, required: true },
  originalName: { type: String, default: '' },
  filename: { type: String, required: true },
  mimetype: { type: String, default: '' },
  size: { type: Number, default: 0 },
  category: {
    type: String,
    enum: ['registration', 'tax', 'license', 'identity', 'address_proof', 'photo', 'other'],
    default: 'other',
  },
  uploadedAt: { type: Date, default: Date.now },
});

const teamSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  department: { type: String, default: '' },
});

const verificationEventSchema = new Schema({
  action: { type: String, required: true },
  from: { type: String, default: '' },
  to: { type: String, default: '' },
  notes: { type: String, default: '' },
  performedBy: { type: String, default: '' },
  performedByRole: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
});

export interface CompanyDocument extends Document {
  companyAlias: string;
  name: string;
  industry: string;
  domain: string;
  description: string;
  foundedYear: number;
  employeeCount: string;
  passwordHash: string;
  registrationNumber: string;
  website: string;
  phone: string;
  contactEmail: string;
  address: { street: string; city: string; state: string; country: string; zipCode: string };
  branches: any[];
  documents: any[];
  thumbnail: { originalName: string; filename: string; mimetype: string; size: number } | null;
  photos: any[];
  teams: any[];
  verificationStatus: 'pending_review' | 'verification_in_progress' | 'verified' | 'rejected';
  verificationNotes: string;
  verifiedAt: Date | null;
  isVerified: boolean;
  isBlocked: boolean;
  verificationHistory: { action: string; from: string; to: string; notes: string; performedBy: string; performedByRole: string; timestamp: Date }[];
}

const companySchema = new Schema<CompanyDocument>(
  {
    companyAlias: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    industry: { type: String, required: true },
    domain: { type: String, default: '', index: true },
    description: { type: String, default: '' },
    foundedYear: { type: Number, default: null },
    employeeCount: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    isPasswordReset: { type: Boolean, default: false },
    registrationNumber: { type: String, default: '' },
    website: { type: String, default: '' },
    phone: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    address: { type: addressSchema, default: () => ({}) },
    branches: { type: [branchSchema] as any, default: [] },
    documents: { type: [documentSchema] as any, default: [] },
    thumbnail: {
      originalName: { type: String, default: '' },
      filename: { type: String, default: '' },
      mimetype: { type: String, default: '' },
      size: { type: Number, default: 0 },
    },
    photos: { type: [photoSchema] as any, default: [] },
    teams: { type: [teamSchema] as any, default: [] },
    verificationStatus: {
      type: String,
      enum: ['pending_review', 'verification_in_progress', 'verified', 'rejected'],
      default: 'pending_review',
    },
    verificationNotes: { type: String, default: '' },
    verifiedAt: { type: Date, default: null },
    isVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    verificationHistory: { type: [verificationEventSchema] as any, default: [] },
  },
  { timestamps: true }
);

companySchema.index({ domain: 1 });

export const Company = mongoose.model<CompanyDocument>('Company', companySchema);
