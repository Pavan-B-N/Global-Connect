import { Company } from '../../models/Company';
import { Recruiter } from '../../models/Recruiter';
import { Job } from '../../models/Job';
import { Employee } from '../../models/Employee';
import { Candidate } from '../../models/Candidate';
import { storageClient, UploadInput } from '../client/storageClient';

function toUploadInputs(files: Express.Multer.File[]): UploadInput[] {
  return files.map(f => ({ originalName: f.originalname, mimetype: f.mimetype, buffer: f.buffer }));
}

class CompanyHandler {
  async getProfile(companyId: string): Promise<Record<string, any> | null> {
    const company = await Company.findById(companyId).select('-passwordHash').lean();
    if (!company) return null;
    const [recruiters, jobs] = await Promise.all([
      Recruiter.find({ companyId }).select('-passwordHash').sort({ createdAt: -1 }).lean(),
      Job.find({ companyId }).sort({ createdAt: -1 }).lean(),
    ]);
    return { ...company, recruiters, jobs, recruiterCount: recruiters.length, jobCount: jobs.length };
  }

  async uploadPhotos(companyId: string, files: Express.Multer.File[], captions: string[]) {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    if ((company.photos?.length || 0) + files.length > 10) {
      return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Max 10 photos allowed' } };
    }
    const uploaded = await storageClient.upload('photos', companyId, toUploadInputs(files));
    const newPhotos = uploaded.map((f: any, i: number) => ({
      originalName: f.originalName, filename: f.filename, mimetype: f.mimetype, size: f.size, caption: captions[i] || '',
    }));
    company.photos.push(...newPhotos);
    await company.save();
    return { status: 200, data: company.photos };
  }

  async listTeams(companyId: string) {
    const company = await Company.findById(companyId).select('teams').lean();
    if (!company) return null;
    return company.teams || [];
  }

  async createTeam(companyId: string, body: { name?: string; description?: string; department?: string }) {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    if (!body.name) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Team name is required' } };
    company.teams.push({ name: body.name, description: body.description || '', department: body.department || '' });
    await company.save();
    return { status: 201, data: company.teams };
  }

  async updateTeam(companyId: string, teamId: string, body: { name?: string; description?: string; department?: string }) {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const team: any = (company.teams as any).id(teamId);
    if (!team) return { status: 404, error: { code: 'NOT_FOUND', message: 'Team not found' } };
    if (body.name) team.name = body.name;
    if (body.description !== undefined) team.description = body.description;
    if (body.department !== undefined) team.department = body.department;
    await company.save();
    return { status: 200, data: company.teams };
  }

  async deleteTeam(companyId: string, teamId: string) {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const idx = company.teams.findIndex((t: any) => String(t._id) === teamId);
    if (idx === -1) return { status: 404, error: { code: 'NOT_FOUND', message: 'Team not found' } };
    company.teams.splice(idx, 1);
    await company.save();
    return { status: 200, data: company.teams };
  }

  async grantRecruiterAccess(companyId: string, employeeId: string) {
    if (!employeeId) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'employeeId is required' } };
    const employee = await Employee.findOne({ _id: employeeId, companyId });
    if (!employee) return { status: 404, error: { code: 'NOT_FOUND', message: 'Employee not found' } };
    if (!employee.candidateId) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Employee must have a linked candidate account' } };
    if (!employee.companyEmail) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Employee must have a company email' } };
    if (employee.accessRoles?.includes('recruiter')) return { status: 409, error: { code: 'DUPLICATE', message: 'Employee already has recruiter access' } };
    const roles = employee.accessRoles || [];
    roles.push('recruiter');
    employee.accessRoles = roles;
    await employee.save();
    return { status: 200, data: { employeeId: employee._id, name: employee.name, companyEmail: employee.companyEmail, accessRoles: employee.accessRoles } };
  }

  async listRecruiters(companyId: string) {
    return Employee.find({ companyId, accessRoles: 'recruiter', isActive: true }).select('-__v').sort({ createdAt: -1 }).lean();
  }

  async addBranch(companyId: string, body: any) {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    if (!company.isVerified) return { status: 403, error: { code: 'FORBIDDEN', message: 'Company must be verified first' } };
    const { name, address, phone, email, isPrimary } = body;
    if (!name) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Branch name is required' } };
    if (isPrimary) company.branches.forEach((b: any) => (b.isPrimary = false));
    company.branches.push({ name, address: address || {}, phone: phone || '', email: email || '', isPrimary: !!isPrimary, photos: [] });
    await company.save();
    return { status: 201, data: company.branches };
  }

  async uploadBranchPhotos(companyId: string, branchId: string, files: Express.Multer.File[]) {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const branch: any = (company.branches as any).id(branchId);
    if (!branch) return { status: 404, error: { code: 'NOT_FOUND', message: 'Branch not found' } };
    if ((branch.photos?.length || 0) + files.length > 10) {
      return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Max 10 photos per branch' } };
    }
    const uploaded = await storageClient.upload('branch-photos', companyId, toUploadInputs(files));
    const newPhotos = uploaded.map((f: any) => ({
      originalName: f.originalName, filename: f.filename, mimetype: f.mimetype, size: f.size, caption: '',
    }));
    branch.photos.push(...newPhotos);
    await company.save();
    return { status: 200, data: branch.photos };
  }

  async updateBranch(companyId: string, branchId: string, body: any) {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const branch: any = (company.branches as any).id(branchId);
    if (!branch) return { status: 404, error: { code: 'NOT_FOUND', message: 'Branch not found' } };
    const { name, address, phone, email, isPrimary } = body;
    if (name !== undefined) branch.name = name;
    if (address !== undefined) Object.assign(branch.address, address);
    if (phone !== undefined) branch.phone = phone;
    if (email !== undefined) branch.email = email;
    if (isPrimary !== undefined) {
      if (isPrimary) company.branches.forEach((b: any) => (b.isPrimary = false));
      branch.isPrimary = isPrimary;
    }
    await company.save();
    return { status: 200, data: branch };
  }

  async deleteBranchPhoto(companyId: string, branchId: string, photoId: string) {
    const company = await Company.findById(companyId);
    if (!company) return { status: 404, error: { code: 'NOT_FOUND', message: 'Company not found' } };
    const branch: any = (company.branches as any).id(branchId);
    if (!branch) return { status: 404, error: { code: 'NOT_FOUND', message: 'Branch not found' } };
    const photo = branch.photos.id(photoId);
    if (!photo) return { status: 404, error: { code: 'NOT_FOUND', message: 'Photo not found' } };
    try { await storageClient.deleteFile(`branch-photos/${companyId}/${photo.filename}`); } catch { /* file may already be gone */ }
    photo.deleteOne();
    await company.save();
    return { status: 200, data: branch.photos };
  }

  async searchCandidates(companyId: string, q: string) {
    const trimmed = q.trim();
    if (trimmed.length < 2) return [];
    const regex = new RegExp(trimmed, 'i');
    return Candidate.find({ isBlocked: false, isActive: true, $or: [{ name: regex }, { email: regex }, { globalAlias: regex }] })
      .select('globalAlias name email phone skills experienceYears headline')
      .limit(20).lean();
  }

  async listEmployees(companyId: string) {
    return Employee.find({ companyId }).sort({ createdAt: -1 }).lean();
  }

  async searchEmployees(companyId: string, q: string) {
    const trimmed = q.trim();
    if (trimmed.length < 2) return [];
    const regex = new RegExp(trimmed, 'i');
    return Employee.find({ companyId, isActive: true, $or: [{ name: regex }, { email: regex }, { employeeId: regex }] }).limit(20).lean();
  }

  async createEmployee(companyId: string, body: any) {
    const { candidateId, candidateAlias, employeeId, name, email, companyEmail, phone, role, department, teamId, teamName, branchId, branchName, dateOfJoining, location, reportsTo, reportsToName } = body;
    if (!candidateId || !candidateAlias) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'A candidate account must be linked' } };
    if (!name || !email) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Name and email are required' } };
    const candidate = await Candidate.findById(candidateId).lean();
    if (!candidate) return { status: 404, error: { code: 'NOT_FOUND', message: 'Candidate account not found' } };
    const existing = await Employee.findOne({ companyId, email: email.toLowerCase() });
    if (existing) return { status: 409, error: { code: 'DUPLICATE', message: 'Employee with this email already exists' } };
    const existingCandidate = await Employee.findOne({ companyId, candidateId });
    if (existingCandidate) return { status: 409, error: { code: 'DUPLICATE', message: 'This candidate is already an employee' } };
    const emp = await Employee.create({ companyId, candidateId, candidateAlias, employeeId, name, email, companyEmail, phone, role, department, teamId, teamName, branchId, branchName, dateOfJoining, location, reportsTo, reportsToName });
    return { status: 201, data: emp };
  }

  async updateEmployee(companyId: string, id: string, body: any) {
    const { name, email, companyEmail, phone, role, department, teamId, teamName, branchId, branchName, dateOfJoining, location, isActive, employeeId, reportsTo, reportsToName } = body;
    const emp = await Employee.findOneAndUpdate(
      { _id: id, companyId },
      { $set: { ...(name !== undefined && { name }), ...(email !== undefined && { email }), ...(companyEmail !== undefined && { companyEmail }), ...(phone !== undefined && { phone }), ...(role !== undefined && { role }), ...(department !== undefined && { department }), ...(teamId !== undefined && { teamId }), ...(teamName !== undefined && { teamName }), ...(branchId !== undefined && { branchId }), ...(branchName !== undefined && { branchName }), ...(dateOfJoining !== undefined && { dateOfJoining }), ...(location !== undefined && { location }), ...(isActive !== undefined && { isActive }), ...(employeeId !== undefined && { employeeId }), ...(reportsTo !== undefined && { reportsTo }), ...(reportsToName !== undefined && { reportsToName }) } },
      { new: true },
    );
    return emp;
  }

  async deleteEmployee(companyId: string, id: string) {
    const emp = await Employee.findOneAndDelete({ _id: id, companyId });
    return emp;
  }
}

export default new CompanyHandler();
