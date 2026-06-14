import mongoose, { Document, Schema } from 'mongoose';

const experienceSchema = new Schema({
  company: { type: String, required: true },
  title: { type: String, required: true },
  location: { type: String, default: '' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, default: null },
  current: { type: Boolean, default: false },
  description: { type: String, default: '' },
});

const educationSchema = new Schema({
  institution: { type: String, required: true },
  degree: { type: String, required: true },
  field: { type: String, default: '' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, default: null },
  grade: { type: String, default: '' },
});

const projectSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  url: { type: String, default: '' },
  skills: { type: [String], default: [] },
});

const recruiterCommentSchema = new Schema({
  authorId: { type: String, required: true },
  authorName: { type: String, required: true },
  recruiterAlias: { type: String, default: '' },
  candidateAlias: { type: String, default: '' },
  authorRole: { type: String, enum: ['recruiter', 'company'], required: true },
  companyName: { type: String, default: '' },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, required: true },
  relationship: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

export interface PhotoMeta {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
}

export interface CandidateDocument extends Document {
  globalAlias: string;
  name: string;
  email: string;
  headline?: string;
  skills: string[];
  experienceYears: number;
  isOpenToWork: boolean;
  trustScore: number;
  experience: any[];
  education: any[];
  projects: any[];
  recruiterComments: any[];
  location: string;
  preferredLocations: string[];
  salaryExpectation: number;
  salaryCurrency: string;
  bio: string;
  noticePeriodDays: number;
  profilePhoto?: PhotoMeta;
  coverPhoto?: PhotoMeta;
  socialLinks: {
    leetcode?: string;
    linkedin?: string;
    codeforces?: string;
    codechef?: string;
    github?: string;
  };
}

const candidateSchema = new Schema<CandidateDocument>(
  {
    globalAlias: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    headline: { type: String, default: '' },
    bio: { type: String, default: '' },
    location: { type: String, default: '' },
    preferredLocations: { type: [String], default: [] },
    salaryExpectation: { type: Number, default: 0 },
    salaryCurrency: { type: String, default: 'USD' },
    noticePeriodDays: { type: Number, default: 0 },
    profilePhoto: {
      filename: { type: String },
      originalName: { type: String },
      mimetype: { type: String },
      size: { type: Number },
    },
    coverPhoto: {
      filename: { type: String },
      originalName: { type: String },
      mimetype: { type: String },
      size: { type: Number },
    },
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0 },
    isOpenToWork: { type: Boolean, default: true },
    trustScore: { type: Number, default: 0 },
    experience: { type: [experienceSchema] as any, default: [] },
    education: { type: [educationSchema] as any, default: [] },
    projects: { type: [projectSchema] as any, default: [] },
    recruiterComments: { type: [recruiterCommentSchema] as any, default: [] },
    socialLinks: {
      leetcode: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      codeforces: { type: String, default: '' },
      codechef: { type: String, default: '' },
      github: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

candidateSchema.index({ skills: 1 });
candidateSchema.index({ trustScore: -1 });
candidateSchema.index({ isOpenToWork: 1 });
candidateSchema.index({ location: 1 });
candidateSchema.index({ salaryExpectation: 1 });

export const Candidate = mongoose.model<CandidateDocument>('Candidate', candidateSchema);
