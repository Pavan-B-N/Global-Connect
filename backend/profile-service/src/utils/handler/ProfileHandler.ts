import { Candidate } from '../../models/Candidate';
import { storageClient, UploadInput } from '../storageClient';
import { ForbiddenError, NotFoundError, ValidationError } from '../../middleware/errors';

function toUploadInput(file: Express.Multer.File): UploadInput {
  return { originalName: file.originalname, mimetype: file.mimetype, buffer: file.buffer };
}

function enrichWithUrls(doc: any): any {
  if (!doc) return doc;
  const obj = doc.toJSON ? doc.toJSON() : { ...doc };
  if (obj.profilePhoto?.filename) {
    obj.profilePhotoUrl = storageClient.getPublicUrl(`photos/${obj.globalAlias}/${obj.profilePhoto.filename}`);
  } else {
    obj.profilePhotoUrl = null;
  }
  if (obj.coverPhoto?.filename) {
    obj.coverPhotoUrl = storageClient.getPublicUrl(`photos/${obj.globalAlias}/${obj.coverPhoto.filename}`);
  } else {
    obj.coverPhotoUrl = null;
  }
  return obj;
}

function calcExperienceYears(experience: any[]): number {
  if (!experience?.length) return 0;
  let totalMonths = 0;
  for (const exp of experience) {
    const start = new Date(exp.startDate);
    const end = exp.current ? new Date() : (exp.endDate ? new Date(exp.endDate) : new Date());
    const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    totalMonths += Math.max(0, months);
  }
  return Math.round((totalMonths / 12) * 10) / 10;
}

class ProfileHandler {
  async search(role: string, query: any): Promise<any[]> {
    if (!['recruiter', 'company', 'admin'].includes(role)) {
      throw new ForbiddenError('Insufficient role');
    }
    const skills = String(query.skills ?? '').trim();
    const openToWork = query.openToWork ? query.openToWork === 'true' : undefined;
    const minExp = query.minExp ? Number(query.minExp) : undefined;
    const maxExp = query.maxExp ? Number(query.maxExp) : undefined;
    const location = String(query.location ?? '').trim();
    const minSalary = query.minSalary ? Number(query.minSalary) : undefined;
    const maxSalary = query.maxSalary ? Number(query.maxSalary) : undefined;
    const search = String(query.search ?? '').trim();

    const filter: Record<string, unknown> = {};
    if (skills) filter.skills = { $in: skills.split(',').map((s: string) => s.trim().toLowerCase()) };
    if (openToWork !== undefined) filter.isOpenToWork = openToWork;
    if (minExp !== undefined && !Number.isNaN(minExp)) {
      filter.experienceYears = { ...(filter.experienceYears as any || {}), $gte: minExp };
    }
    if (maxExp !== undefined && !Number.isNaN(maxExp)) {
      filter.experienceYears = { ...(filter.experienceYears as any || {}), $lte: maxExp };
    }
    if (location) filter.location = { $regex: location, $options: 'i' };
    if (minSalary !== undefined && !Number.isNaN(minSalary)) {
      filter.salaryExpectation = { ...(filter.salaryExpectation as any || {}), $gte: minSalary };
    }
    if (maxSalary !== undefined && !Number.isNaN(maxSalary)) {
      filter.salaryExpectation = { ...(filter.salaryExpectation as any || {}), $lte: maxSalary };
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { headline: { $regex: search, $options: 'i' } },
        { skills: { $in: [new RegExp(search, 'i')] } },
      ];
    }

    return Candidate.find(filter)
      .select('globalAlias name headline skills experienceYears isOpenToWork trustScore location salaryExpectation salaryCurrency preferredLocations noticePeriodDays')
      .sort({ trustScore: -1, experienceYears: -1 })
      .limit(100).lean();
  }

  async getByAlias(globalAlias: string): Promise<any> {
    const profile = await Candidate.findOne({ globalAlias }).select('-__v').lean();
    if (!profile) throw new NotFoundError('Candidate');
    return enrichWithUrls(profile);
  }

  async updateProfile(userId: string, body: any): Promise<any> {
    const update: Record<string, unknown> = {};
    if (typeof body.headline === 'string') update.headline = body.headline.trim();
    if (typeof body.bio === 'string') update.bio = body.bio.trim();
    if (typeof body.location === 'string') update.location = body.location.trim();
    if (Array.isArray(body.skills)) update.skills = body.skills.map((s: string) => String(s).toLowerCase().trim()).filter(Boolean);
    if (Array.isArray(body.preferredLocations)) update.preferredLocations = body.preferredLocations;
    if (typeof body.salaryExpectation === 'number') update.salaryExpectation = body.salaryExpectation;
    if (typeof body.salaryCurrency === 'string') update.salaryCurrency = body.salaryCurrency;
    if (typeof body.noticePeriodDays === 'number') update.noticePeriodDays = body.noticePeriodDays;
    if (body.socialLinks && typeof body.socialLinks === 'object') {
      const sl = body.socialLinks;
      if (typeof sl.leetcode === 'string') update['socialLinks.leetcode'] = sl.leetcode.trim();
      if (typeof sl.linkedin === 'string') update['socialLinks.linkedin'] = sl.linkedin.trim();
      if (typeof sl.codeforces === 'string') update['socialLinks.codeforces'] = sl.codeforces.trim();
      if (typeof sl.codechef === 'string') update['socialLinks.codechef'] = sl.codechef.trim();
      if (typeof sl.github === 'string') update['socialLinks.github'] = sl.github.trim();
    }

    const profile = await Candidate.findByIdAndUpdate(userId, update, { new: true }).lean();
    if (!profile) throw new NotFoundError('Candidate');
    return enrichWithUrls(profile);
  }

  async toggleOpenToWork(userId: string, isOpenToWork: boolean): Promise<any> {
    const profile = await Candidate.findByIdAndUpdate(userId, { isOpenToWork: Boolean(isOpenToWork) }, { new: true }).select('globalAlias name isOpenToWork').lean();
    if (!profile) throw new NotFoundError('Candidate');
    return profile;
  }

  async updateName(userId: string, name: string): Promise<any> {
    const trimmed = (name ?? '').trim();
    if (!trimmed) throw new ValidationError('Name is required');
    const profile = await Candidate.findByIdAndUpdate(userId, { name: trimmed }, { new: true }).lean();
    if (!profile) throw new NotFoundError('Candidate');
    return enrichWithUrls(profile);
  }

  // ── Experience CRUD ──

  async addExperience(userId: string, body: any): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    candidate.experience.push(body);
    candidate.experienceYears = calcExperienceYears(candidate.experience);
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async updateExperience(userId: string, expId: string, body: any): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    const exp = (candidate.experience as any).id(expId);
    if (!exp) throw new NotFoundError('Experience');
    Object.assign(exp, body);
    candidate.experienceYears = calcExperienceYears(candidate.experience);
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async deleteExperience(userId: string, expId: string): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    (candidate.experience as any).pull({ _id: expId });
    candidate.experienceYears = calcExperienceYears(candidate.experience);
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  // ── Education CRUD ──

  async addEducation(userId: string, body: any): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    candidate.education.push(body);
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async updateEducation(userId: string, eduId: string, body: any): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    const edu = (candidate.education as any).id(eduId);
    if (!edu) throw new NotFoundError('Education');
    Object.assign(edu, body);
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async deleteEducation(userId: string, eduId: string): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    (candidate.education as any).pull({ _id: eduId });
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  // ── Projects CRUD ──

  async addProject(userId: string, body: any): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    candidate.projects.push(body);
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async updateProject(userId: string, projId: string, body: any): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    const proj = (candidate.projects as any).id(projId);
    if (!proj) throw new NotFoundError('Project');
    Object.assign(proj, body);
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async deleteProject(userId: string, projId: string): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    (candidate.projects as any).pull({ _id: projId });
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  // ── Comments ──

  async addComment(globalAlias: string, authorId: string, role: string, body: any): Promise<any[]> {
    if (!['recruiter', 'company'].includes(role)) {
      throw new ForbiddenError('Only recruiters or companies can leave comments');
    }
    const candidate = await Candidate.findOne({ globalAlias });
    if (!candidate) throw new NotFoundError('Candidate');
    const { authorName, recruiterAlias, candidateAlias, companyName, rating, comment, relationship } = body;
    if (!authorName || !rating || !comment) throw new ValidationError('authorName, rating, comment required');
    candidate.recruiterComments.push({
      authorId, authorName,
      recruiterAlias: recruiterAlias || '',
      candidateAlias: candidateAlias || globalAlias,
      authorRole: role,
      companyName: companyName || '',
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment,
      relationship: relationship || '',
    });
    await candidate.save();
    return candidate.recruiterComments;
  }

  async getComments(globalAlias: string): Promise<any[]> {
    const candidate = await Candidate.findOne({ globalAlias }).select('recruiterComments').lean();
    if (!candidate) throw new NotFoundError('Candidate');
    return candidate.recruiterComments || [];
  }

  // ── Photos ──

  async uploadPhoto(userId: string, file: Express.Multer.File): Promise<any> {
    if (!file) throw new ValidationError('No photo file provided');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      throw new ValidationError('Only JPEG, PNG, WebP images are allowed');
    }
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    if (candidate.profilePhoto?.filename) {
      try { await storageClient.deleteFile(`photos/${candidate.globalAlias}/${candidate.profilePhoto.filename}`); } catch { /* ignore */ }
    }
    const [uploaded] = await storageClient.upload('photos', candidate.globalAlias, [toUploadInput(file)]);
    candidate.profilePhoto = { filename: uploaded.filename, originalName: uploaded.originalName, mimetype: uploaded.mimetype, size: uploaded.size };
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async deletePhoto(userId: string): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    if (candidate.profilePhoto?.filename) {
      try { await storageClient.deleteFile(`photos/${candidate.globalAlias}/${candidate.profilePhoto.filename}`); } catch { /* ignore */ }
    }
    candidate.profilePhoto = undefined;
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async uploadCover(userId: string, file: Express.Multer.File): Promise<any> {
    if (!file) throw new ValidationError('No cover file provided');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      throw new ValidationError('Only JPEG, PNG, WebP images are allowed');
    }
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    if (candidate.coverPhoto?.filename) {
      try { await storageClient.deleteFile(`photos/${candidate.globalAlias}/${candidate.coverPhoto.filename}`); } catch { /* ignore */ }
    }
    const [uploaded] = await storageClient.upload('photos', candidate.globalAlias, [toUploadInput(file)]);
    candidate.coverPhoto = { filename: uploaded.filename, originalName: uploaded.originalName, mimetype: uploaded.mimetype, size: uploaded.size };
    await candidate.save();
    return enrichWithUrls(candidate);
  }

  async deleteCover(userId: string): Promise<any> {
    const candidate = await Candidate.findById(userId);
    if (!candidate) throw new NotFoundError('Candidate');
    if (candidate.coverPhoto?.filename) {
      try { await storageClient.deleteFile(`photos/${candidate.globalAlias}/${candidate.coverPhoto.filename}`); } catch { /* ignore */ }
    }
    candidate.coverPhoto = undefined;
    await candidate.save();
    return enrichWithUrls(candidate);
  }
}

export default new ProfileHandler();
