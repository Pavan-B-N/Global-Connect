import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { Company } from '../../models/Company';
import { Recruiter } from '../../models/Recruiter';
import { Job } from '../../models/Job';
import { storageClient, UploadInput } from '../client/storageClient';

function toUploadInputs(files: Express.Multer.File[]): UploadInput[] {
  return files.map(f => ({ originalName: f.originalname, mimetype: f.mimetype, buffer: f.buffer }));
}

function logCredentials(companyAlias: string, contactEmail: string, password: string) {
  const logDir = path.join(__dirname, '../../../logs');
  fs.mkdirSync(logDir, { recursive: true });
  const logLine = '[' + new Date().toISOString() + '] Company "' + companyAlias + '" verified. Email: ' + contactEmail + ' | Password: ' + password + '\n';
  fs.appendFileSync(path.join(logDir, 'credentials.log'), logLine);
  console.log('\n========================================');
  console.log('CREDENTIALS SENT (simulated email)');
  console.log('  To: ' + contactEmail);
  console.log('  Company Alias: ' + companyAlias);
  console.log('  Password: ' + password);
  console.log('========================================\n');
}

const VACTION_LABELS: Record<string, string> = {
  pending_review: 'Opened for Review',
  verification_in_progress: 'Started Verification',
  verified: 'Marked Verified',
  rejected: 'Rejected',
};

class AdminHandler {
  async getStats(): Promise<Record<string, number>> {
    const [totalCompanies, verifiedCompanies, pendingCompanies, rejectedCompanies, totalRecruiters, totalJobs] = await Promise.all([
      Company.countDocuments({}), Company.countDocuments({ verificationStatus: 'verified' }),
      Company.countDocuments({ verificationStatus: { $in: ['pending_review', 'verification_in_progress'] } }),
      Company.countDocuments({ verificationStatus: 'rejected' }), Recruiter.countDocuments({}), Job.countDocuments({}),
    ]);
    return { totalCompanies, verifiedCompanies, pendingCompanies, rejectedCompanies, totalRecruiters, totalJobs };
  }

  async listCompanies(): Promise<any[]> {
    return Company.find({}).select(
      'companyAlias name industry domain contactEmail website phone verificationStatus isVerified isBlocked thumbnail createdAt updatedAt'
    ).sort({ createdAt: -1 }).lean();
  }

  async getCompany(id: string): Promise<Record<string, any> | null> {
    const company = await Company.findById(id)
      .select('companyAlias name industry domain description foundedYear employeeCount registrationNumber website phone contactEmail address thumbnail verificationStatus verificationNotes isVerified isBlocked verifiedAt createdAt updatedAt')
      .lean();
    if (!company) return null;
    const cid = String(company._id);
    const [recruiterCount, jobCount, docCount, branchCount] = await Promise.all([
      Recruiter.countDocuments({ companyId: cid }),
      Job.countDocuments({ companyId: cid }),
      Company.findById(id).select('documents').lean().then((c: any) => c?.documents?.length || 0),
      Company.findById(id).select('branches').lean().then((c: any) => c?.branches?.length || 0),
    ]);
    const thumbnail = (company as any).thumbnail?.filename
      ? { ...(company as any).thumbnail, url: storageClient.getPublicUrl(`thumbnails/${cid}/${(company as any).thumbnail.filename}`) }
      : (company as any).thumbnail;
    return { ...company, thumbnail, recruiterCount, jobCount, docCount, branchCount };
  }

  async getCompanyBranches(id: string): Promise<any[] | null> {
    const company = await Company.findById(id).select('branches').lean();
    if (!company) return null;
    const cid = String(company._id);
    return ((company as any).branches || []).map((b: any) => ({
      ...b,
      photos: (b.photos || []).map((p: any) => ({ ...p, url: storageClient.getPublicUrl(`branch-photos/${cid}/${p.filename}`) })),
    }));
  }

  async getCompanyDocuments(id: string): Promise<any[] | null> {
    const company = await Company.findById(id).select('documents').lean();
    if (!company) return null;
    return (company as any).documents || [];
  }

  async getCompanyVerification(id: string): Promise<Record<string, any> | null> {
    const company = await Company.findById(id).select('verificationStatus verificationNotes isVerified verifiedAt verificationHistory').lean();
    if (!company) return null;
    return company;
  }

  async createCompany(body: any, files: { documents?: Express.Multer.File[]; thumbnail?: Express.Multer.File[]; photos?: Express.Multer.File[] }, adminUserId: string): Promise<Record<string, any>> {
    const { companyAlias, name, industry, domain, description, foundedYear, employeeCount, registrationNumber, website, phone, contactEmail,
      addressStreet, addressCity, addressState, addressCountry, addressZipCode, documentCategories } = body;

    if (!companyAlias || !name || !industry || !website || !contactEmail) {
      return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'companyAlias, name, industry, website, and contactEmail are required' } };
    }

    const normalizedAlias = companyAlias.toLowerCase().trim();
    const exists = await Company.findOne({ companyAlias: normalizedAlias }).lean();
    if (exists) return { status: 409, error: { code: 'DUPLICATE', message: 'companyAlias already exists' } };

    const tempPassword = 'GC_' + crypto.randomBytes(8).toString('base64url');
    const passwordHash = await bcrypt.hash(tempPassword, 12);

    const categories = documentCategories ? (Array.isArray(documentCategories) ? documentCategories : documentCategories.split(',')) : [];
    const docFiles = files.documents || [];
    const hasRegistrationDoc = categories.some((c: string) => c === 'registration');
    if (!hasRegistrationDoc || docFiles.length === 0) {
      return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'At least one registration document is required' } };
    }

    const thumbFile = files.thumbnail?.[0];
    const photoFiles = files.photos || [];

    const company = await Company.create({
      companyAlias: normalizedAlias, name, industry, domain: (domain || '').toLowerCase().trim(),
      description: description || '', foundedYear: foundedYear ? Number(foundedYear) : null, employeeCount: employeeCount || '',
      passwordHash, registrationNumber: registrationNumber || '', website, phone: phone || '', contactEmail,
      address: { street: addressStreet || '', city: addressCity || '', state: addressState || '', country: addressCountry || '', zipCode: addressZipCode || '' },
      branches: [{ name: name + ' - HQ', address: { street: addressStreet || '', city: addressCity || '', state: addressState || '', country: addressCountry || '', zipCode: addressZipCode || '' }, phone: phone || '', email: contactEmail || '', isPrimary: true, photos: [] }],
      documents: [], thumbnail: null, verificationStatus: 'pending_review', isVerified: false,
      verificationHistory: [{ action: 'Company Created', from: '', to: 'pending_review', notes: 'Created by admin', performedBy: adminUserId, performedByRole: 'admin', timestamp: new Date() }],
    });
    const cid = String(company._id);

    const [uploadedDocs, uploadedThumbs, uploadedPhotos] = await Promise.all([
      docFiles.length ? storageClient.upload('documents', cid, toUploadInputs(docFiles)) : Promise.resolve([]),
      thumbFile ? storageClient.upload('thumbnails', cid, toUploadInputs([thumbFile])) : Promise.resolve([]),
      photoFiles.length ? storageClient.upload('branch-photos', cid, toUploadInputs(photoFiles)) : Promise.resolve([]),
    ]);

    company.documents = uploadedDocs.map((f: any, i: number) => ({
      name: f.originalName.replace(/\.[^.]+$/, ''), originalName: f.originalName, filename: f.filename, mimetype: f.mimetype, size: f.size, category: categories[i] || 'other',
    })) as any;
    company.thumbnail = uploadedThumbs[0] ? { originalName: uploadedThumbs[0].originalName, filename: uploadedThumbs[0].filename, mimetype: uploadedThumbs[0].mimetype, size: uploadedThumbs[0].size } : null;
    const hqBranch = company.branches[0] as any;
    hqBranch.photos = uploadedPhotos.map((f: any) => ({
      originalName: f.originalName, filename: f.filename, mimetype: f.mimetype, size: f.size, caption: '',
    }));
    await company.save();

    logCredentials(normalizedAlias, contactEmail, tempPassword);
    return { status: 201, data: { companyId: company._id, companyAlias: normalizedAlias, contactEmail, tempPassword } };
  }

  async updateCompany(id: string, body: any): Promise<any> {
    const company = await Company.findById(id);
    if (!company) return null;
    const { name, industry, domain, description, foundedYear, employeeCount, registrationNumber, website, phone, contactEmail, address } = body;
    if (name) company.name = name;
    if (industry) company.industry = industry;
    if (domain !== undefined) company.domain = domain.toLowerCase().trim();
    if (description !== undefined) company.description = description;
    if (foundedYear !== undefined) company.foundedYear = foundedYear;
    if (employeeCount !== undefined) company.employeeCount = employeeCount;
    if (registrationNumber !== undefined) company.registrationNumber = registrationNumber;
    if (website !== undefined) company.website = website;
    if (phone !== undefined) company.phone = phone;
    if (contactEmail !== undefined) company.contactEmail = contactEmail;
    if (address) company.address = { ...company.address, ...address };
    await company.save();
    return company;
  }

  async uploadDocuments(companyId: string, files: Express.Multer.File[], category: string): Promise<Record<string, any>> {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const validCategories = ['registration', 'tax', 'license', 'identity', 'address_proof', 'photo', 'other'];
    if (!category || !validCategories.includes(category)) {
      return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Valid document category is required: ' + validCategories.join(', ') } };
    }
    const uploaded = await storageClient.upload('documents', companyId, toUploadInputs(files));
    const newDocs = uploaded.map((f: any) => ({
      name: f.originalName.replace(/\.[^.]+$/, ''), originalName: f.originalName, filename: f.filename, mimetype: f.mimetype, size: f.size, category,
    }));
    company.documents.push(...newDocs);
    await company.save();
    return { status: 200, data: company.documents };
  }

  async downloadDocument(companyId: string, docId: string): Promise<Record<string, any>> {
    const company = await Company.findById(companyId).lean();
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const doc: any = company.documents?.find((d: any) => String(d._id) === docId);
    if (!doc) return { status: 404, error: { code: 'NOT_FOUND', message: 'Document not found' } };
    try {
      const stream = await storageClient.getFileStream(`documents/${companyId}/${doc.filename}`);
      return { stream, originalName: doc.originalName, mimetype: doc.mimetype };
    } catch {
      return { status: 404, error: { code: 'NOT_FOUND', message: 'File not found in storage' } };
    }
  }

  async deleteDocument(companyId: string, docId: string): Promise<Record<string, any>> {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const docIdx = company.documents.findIndex((d: any) => String(d._id) === docId);
    if (docIdx === -1) return { status: 404, error: { code: 'NOT_FOUND', message: 'Document not found' } };
    const doc = company.documents[docIdx];
    try { await storageClient.deleteFile(`documents/${companyId}/${doc.filename}`); } catch { /* file may already be gone */ }
    company.documents.splice(docIdx, 1);
    await company.save();
    return { status: 200, data: { deleted: true } };
  }

  async updateVerification(companyId: string, status: string | undefined, notes: string | undefined, userId: string, userRole: string): Promise<Record<string, any>> {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const validTransitions: Record<string, string[]> = {
      pending_review: ['verification_in_progress', 'rejected'],
      verification_in_progress: ['verified', 'rejected'],
      rejected: ['pending_review'],
    };
    const current = company.verificationStatus;
    if (!status || !(validTransitions[current] || []).includes(status)) {
      return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Cannot transition from ' + current + ' to ' + status } };
    }
    const prevStatus = company.verificationStatus;
    company.verificationStatus = status as any;
    if (notes !== undefined) company.verificationNotes = notes;
    if (status === 'verified') {
      company.isVerified = true;
      company.verifiedAt = new Date();
    }
    if (status === 'rejected') { company.isVerified = false; company.verifiedAt = null; }
    company.verificationHistory.push({
      action: VACTION_LABELS[status] || status,
      from: prevStatus, to: status, notes: notes || '',
      performedBy: userId, performedByRole: userRole, timestamp: new Date(),
    });
    await company.save();
    return { status: 200, data: company };
  }

  async toggleBlock(companyId: string, userId: string, userRole: string): Promise<Record<string, any> | null> {
    const company = await Company.findById(companyId);
    if (!company) return null;
    const wasBlocked = company.isBlocked;
    company.isBlocked = !company.isBlocked;
    company.verificationHistory.push({
      action: company.isBlocked ? 'Blocked' : 'Unblocked',
      from: wasBlocked ? 'blocked' : 'active',
      to: company.isBlocked ? 'blocked' : 'active',
      notes: '', performedBy: userId, performedByRole: userRole, timestamp: new Date(),
    });
    await company.save();
    return { _id: company._id, isBlocked: company.isBlocked };
  }

  async setBranchPrimary(companyId: string, branchId: string): Promise<Record<string, any>> {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const branch: any = (company.branches as any).id(branchId);
    if (!branch) return { status: 404, error: { code: 'NOT_FOUND', message: 'Branch not found' } };
    company.branches.forEach((b: any) => (b.isPrimary = false));
    branch.isPrimary = true;
    await company.save();
    return { status: 200, data: company.branches };
  }

  async servePhoto(folder: string, companyId: string, filename: string): Promise<import('stream').Readable> {
    return storageClient.getFileStream(`${folder}/${companyId}/${filename}`);
  }
}

export default new AdminHandler();
