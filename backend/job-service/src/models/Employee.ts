import mongoose, { Document, Schema } from 'mongoose';

export interface EmployeeDocument extends Document {
  companyId: string;
  name: string;
  branchId: string;
  branchName: string;
}

const employeeSchema = new Schema<EmployeeDocument>(
  {
    companyId: { type: String, required: true },
    name: { type: String, default: '' },
    branchId: { type: String, default: '' },
    branchName: { type: String, default: '' },
  },
  { timestamps: true, strict: false }
);

export const Employee = mongoose.model<EmployeeDocument>('Employee', employeeSchema);
