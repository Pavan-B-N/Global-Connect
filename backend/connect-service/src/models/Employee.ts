import mongoose, { Schema } from 'mongoose';

const employeeSchema = new Schema(
  {
    companyId: { type: String },
    name: { type: String },
    role: { type: String },
    reportsTo: { type: String },
    reportsToName: { type: String },
    isActive: { type: Boolean },
  },
  { strict: false, timestamps: true }
);

export const Employee = mongoose.model('Employee', employeeSchema);
