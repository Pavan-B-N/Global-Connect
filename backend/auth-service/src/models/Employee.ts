import mongoose, { Document, Schema } from 'mongoose';

export interface EmployeeDocument extends Document {
  companyId: string;
  candidateId: string;
  candidateAlias: string;
  name: string;
  email: string;
  companyEmail: string;
  accessRoles: string[];
  isActive: boolean;
}

const employeeSchema = new Schema<EmployeeDocument>(
  {
    companyId: { type: String, required: true, index: true },
    candidateId: { type: String, default: '', index: true },
    candidateAlias: { type: String, default: '' },
    name: { type: String, required: true },
    email: { type: String, required: true },
    companyEmail: { type: String, default: '' },
    accessRoles: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Employee = mongoose.model<EmployeeDocument>('Employee', employeeSchema);
