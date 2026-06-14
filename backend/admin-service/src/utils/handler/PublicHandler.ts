import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Company } from '../../models/Company';
import { Recruiter } from '../../models/Recruiter';
import { storageClient, UploadInput } from '../client/storageClient';

function toUploadInputs(files: Express.Multer.File[]): UploadInput[] {
  return files.map(f => ({ originalName: f.originalname, mimetype: f.mimetype, buffer: f.buffer }));
}

function enrichCompanyUrls(company: any): any {
  const cid = String(company._id);
  const photos = (company.photos || []).map((p: any) => ({ ...p, url: storageClient.getPublicUrl(`photos/${cid}/${p.filename}`) }));
  const thumbnail = company.thumbnail?.filename
    ? { ...company.thumbnail, url: storageClient.getPublicUrl(`thumbnails/${cid}/${company.thumbnail.filename}`) }
    : company.thumbnail;
  const branches = (company.branches || []).map((b: any) => ({
    ...b,
    photos: (b.photos || []).map((p: any) => ({ ...p, url: storageClient.getPublicUrl(`branch-photos/${cid}/${p.filename}`) })),
  }));
  return { ...company, thumbnail, photos, branches };
}

class PublicHandler {
  async checkAlias(alias: string) {
    const cleaned = alias.toLowerCase().trim();
    if (!cleaned || cleaned.length < 2) return { available: false, reason: 'Alias too short' };
    const exists = await Company.findOne({ companyAlias: cleaned }).lean();
    return { available: !exists };
  }

  async registerCompany(body: any, files: Express.Multer.File[]) {
    const { name, industry, domain, description, registrationNumber, website, phone, contactEmail,
      addressStreet, addressCity, addressState, addressCountry, addressZipCode,
      foundedYear, employeeCount, documentCategories,
      branchName, branchPhone, branchEmail, branchStreet, branchCity, branchState, branchCountry, branchZipCode } = body;

    if (!name || !industry || !domain || !contactEmail || !registrationNumber) {
      return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'name, industry, domain, contactEmail, and registrationNumber are required' } };
    }

    const companyAlias = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
    const exists = await Company.findOne({ $or: [{ companyAlias }, { domain: domain.toLowerCase().trim() }] }).lean();
    if (exists) return { status: 409, error: { code: 'DUPLICATE', message: 'Company name or domain already registered' } };

    const tempHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);
    const categories = documentCategories ? (Array.isArray(documentCategories) ? documentCategories : documentCategories.split(',')) : [];

    const uploadedDocs = files.length ? await storageClient.upload('documents', 'general', toUploadInputs(files)) : [];
    const documents = uploadedDocs.map((f: any, i: number) => ({
      name: f.originalName.replace(/\.[^.]+$/, ''), originalName: f.originalName, filename: f.filename, mimetype: f.mimetype, size: f.size, category: categories[i] || 'other',
    }));

    const primaryBranch = {
      name: branchName || name + ' HQ',
      address: { street: branchStreet || addressStreet || '', city: branchCity || addressCity || '', state: branchState || addressState || '', country: branchCountry || addressCountry || '', zipCode: branchZipCode || addressZipCode || '' },
      phone: branchPhone || phone || '', email: branchEmail || contactEmail || '', isPrimary: true, photos: [],
    };

    const company = await Company.create({
      companyAlias, name, industry, domain: domain.toLowerCase().trim(), description: description || '',
      foundedYear: foundedYear ? Number(foundedYear) : null, employeeCount: employeeCount || '',
      passwordHash: tempHash, registrationNumber, website: website || '', phone: phone || '', contactEmail,
      address: { street: addressStreet || '', city: addressCity || '', state: addressState || '', country: addressCountry || '', zipCode: addressZipCode || '' },
      branches: [primaryBranch], documents, verificationStatus: 'pending_review', isVerified: false,
      verificationHistory: [{ action: 'Company Registered', from: '', to: 'pending_review', notes: 'Self-registration submitted', performedBy: 'system', performedByRole: 'system', timestamp: new Date() }],
    });

    return { status: 201, data: { message: 'Registration submitted. You will receive credentials once verified.', companyId: company._id } };
  }

  async getPublicCompany(companyId: string) {
    const company = await Company.findById(companyId)
      .select('companyAlias name industry domain description foundedYear employeeCount website phone contactEmail address branches thumbnail photos')
      .lean();
    if (!company) return null;
    return enrichCompanyUrls(company);
  }

  async getPublicRecruiter(recruiterId: string) {
    const recruiter = await Recruiter.findById(recruiterId)
      .select('name title about teamName companyId')
      .lean();
    if (!recruiter) return null;
    const teamSize = (recruiter as any).teamName
      ? await Recruiter.countDocuments({ companyId: (recruiter as any).companyId, teamName: (recruiter as any).teamName, isActive: true })
      : 0;
    return { ...(recruiter as any), teamSize };
  }
}

export default new PublicHandler();
