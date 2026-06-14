import mongoose, { Schema } from 'mongoose';

const companySchema = new Schema(
  {
    companyAlias: { type: String },
    name: { type: String },
  },
  { strict: false, timestamps: true }
);

export const Company = mongoose.model('Company', companySchema);
