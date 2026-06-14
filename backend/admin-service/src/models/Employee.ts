import mongoose, { Document, Schema } from 'mongoose';

export interface EmployeeDocument extends Document {
  companyId: string;
  candidateId: string;
  candidateAlias: string;
  employeeId: string;
  name: string;
  email: string;
  companyEmail: string;
  phone: string;
  role: string;
  department: string;
  teamId: string;
  teamName: string;
  branchId: string;
  branchName: string;
  dateOfJoining: Date | null;
  location: string;
  reportsTo: string;
  reportsToName: string;
  accessRoles: string[];
  isActive: boolean;
}

const employeeSchema = new Schema<EmployeeDocument>(
  {
    companyId: { type: String, required: true, index: true },
    candidateId: { type: String, default: '', index: true },
    candidateAlias: { type: String, default: '' },
    employeeId: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    companyEmail: { type: String, default: '', lowercase: true, trim: true },
    phone: { type: String, default: '' },
    role: { type: String, default: '' },
    department: { type: String, default: '' },
    teamId: { type: String, default: '' },
    teamName: { type: String, default: '' },
    branchId: { type: String, default: '' },
    branchName: { type: String, default: '' },
    dateOfJoining: { type: Date, default: null },
    location: { type: String, default: '' },
    reportsTo: { type: String, default: '', index: true },
    reportsToName: { type: String, default: '' },
    accessRoles: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

employeeSchema.index({ companyId: 1, email: 1 }, { unique: true });

export const Employee = mongoose.model<EmployeeDocument>('Employee', employeeSchema);
