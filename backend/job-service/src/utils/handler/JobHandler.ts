import { Application } from '../../models/Application';
import { Candidate } from '../../models/Candidate';
import { Employee } from '../../models/Employee';
import { Job } from '../../models/Job';
import { ForbiddenError, NotFoundError, ValidationError } from '../../middleware/errors';

const VALID_STATUSES = ['submitted', 'shortlisted', 'interviewing', 'hired', 'rejected', 'closed'];

class JobHandler {
  async createJob(role: string, userId: string, companyId: string, body: any): Promise<any> {
    if (role !== 'recruiter') throw new ForbiddenError('Only recruiters can post jobs');
    const { title, description, requiredSkills, experienceMin, experienceMax, location, jobType, salaryMin, salaryMax, salaryCurrency, companyName, recruiterName } = body;
    if (!title || !description) throw new ValidationError('title and description are required');

    const employee = await Employee.findById(userId).lean();

    return Job.create({
      companyId,
      companyName: companyName || '',
      postedByRecruiterId: userId,
      recruiterName: recruiterName || employee?.name || '',
      recruiterTitle: (employee as any)?.role || (employee as any)?.department || '',
      recruiterTeamName: (employee as any)?.teamName || '',
      recruiterDepartment: (employee as any)?.department || '',
      recruiterAbout: (employee as any)?.about || '',
      title,
      description,
      location: location || '',
      branchId: employee?.branchId || '',
      branchName: employee?.branchName || '',
      jobType: jobType || 'full-time',
      salaryMin: salaryMin ?? 0,
      salaryMax: salaryMax ?? 0,
      salaryCurrency: salaryCurrency || 'USD',
      requiredSkills: (requiredSkills ?? []).map((s: string) => String(s).toLowerCase().trim()),
      experienceMin: experienceMin ?? 0,
      experienceMax: experienceMax ?? 30,
      status: 'active',
      isActive: true,
    });
  }

  async listJobs(role: string, userId: string): Promise<any[]> {
    if (role === 'recruiter' && userId) {
      return Job.find({ postedByRecruiterId: userId }).sort({ createdAt: -1 }).lean();
    }

    const allJobs = await Job.find({ status: 'active', isActive: true }).sort({ createdAt: -1 }).lean();

    // For candidates: filter to only jobs where skill match >= 70%
    if (role === 'candidate' && userId) {
      const candidate = await Candidate.findById(userId).lean();
      if (candidate) {
        const candidateSkills = new Set(
          ((candidate as any).skills || []).map((s: any) => String(s).toLowerCase().trim())
        );
        return allJobs.filter((job: any) => {
          const required: string[] = job.requiredSkills || [];
          if (required.length === 0) return true; // no skills required = show to everyone
          const matched = required.filter((s: string) => candidateSkills.has(s));
          return (matched.length / required.length) * 100 >= 70;
        });
      }
    }

    return allJobs;
  }

  async updateJob(role: string, jobId: string, body: any): Promise<any> {
    if (role !== 'recruiter') throw new ForbiddenError('Only recruiters can edit jobs');
    const allowedFields = ['title', 'description', 'requiredSkills', 'experienceMin', 'experienceMax', 'location', 'jobType', 'salaryMin', 'salaryMax', 'salaryCurrency'];
    const updates: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) {
        updates[key] = key === 'requiredSkills'
          ? (body[key] as string[]).map((s: string) => String(s).toLowerCase().trim())
          : body[key];
      }
    }
    if (Object.keys(updates).length === 0) throw new ValidationError('No valid fields to update');
    const job = await Job.findByIdAndUpdate(jobId, updates, { new: true }).lean();
    if (!job) throw new NotFoundError('Job');
    return job;
  }

  async updateJobStatus(role: string, jobId: string, status: string): Promise<any> {
    if (!['recruiter', 'company'].includes(role)) throw new ForbiddenError('Insufficient role');
    if (!status || !['active', 'closed'].includes(status)) throw new ValidationError('Status must be active or closed');
    const job = await Job.findByIdAndUpdate(jobId, { status, isActive: status === 'active' }, { new: true }).lean();
    if (!job) throw new NotFoundError('Job');
    return job;
  }

  async applyToJob(role: string, candidateId: string, jobId: string): Promise<any> {
    if (role !== 'candidate' || !candidateId) throw new ForbiddenError('Candidate role required');

    const job = await Job.findById(jobId).lean();
    if (!job || job.status === 'closed' || !job.isActive) throw new NotFoundError('Job not found or closed');

    const existingApp = await Application.findOne({ jobId, candidateId }).lean();
    if (existingApp) throw new ValidationError('Already applied to this job');

    const candidate = await Candidate.findById(candidateId).lean();
    if (!candidate) throw new NotFoundError('Candidate');

    const requiredSkills = job.requiredSkills ?? [];
    const candidateSkills = (candidate.skills ?? []).map((s: any) => String(s).toLowerCase().trim());
    const matchedSkills = requiredSkills.filter((s: any) => candidateSkills.includes(s));
    const missingSkills = requiredSkills.filter((s: any) => !candidateSkills.includes(s));

    // Gate: candidate must match >= 70% of required skills
    const skillMatchPct = requiredSkills.length === 0 ? 100 : Math.round((matchedSkills.length / requiredSkills.length) * 100);
    if (skillMatchPct < 70) throw new ValidationError('You need at least 70% skill match to apply for this job');

    const skillScore = skillMatchPct;
    const expAdjustment = candidate.experienceYears >= (job.experienceMin ?? 0) ? 10 : -10;
    const resumeScore = Math.max(0, Math.min(100, skillScore + expAdjustment));

    return Application.create({ jobId: job._id, candidateId, resumeScore, matchedSkills, missingSkills, status: 'submitted' });
  }

  async getMyApplicationStats(role: string, candidateId: string): Promise<Record<string, number>> {
    if (role !== 'candidate' || !candidateId) throw new ForbiddenError('Candidate role required');
    const apps = await Application.find({ candidateId }).select('status jobId').lean();
    const jobIds = [...new Set(apps.map(a => String(a.jobId)))];
    const closedJobs = await Job.find({ _id: { $in: jobIds }, status: 'closed' }).select('_id').lean();
    const closedSet = new Set(closedJobs.map(j => String(j._id)));
    const counts: Record<string, number> = { total: apps.length };
    for (const a of apps) {
      counts[a.status] = (counts[a.status] || 0) + 1;
      if (closedSet.has(String(a.jobId))) counts['closed'] = (counts['closed'] || 0) + 1;
    }
    return counts;
  }

  async getMyApplications(role: string, candidateId: string, query: any): Promise<{ data: any[]; pagination: any }> {
    if (role !== 'candidate' || !candidateId) throw new ForbiddenError('Candidate role required');

    const { status, page: pageQ, limit: limitQ } = query as { status?: string; page?: string; limit?: string };
    const page = Math.max(1, parseInt(pageQ || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(limitQ || '20', 10) || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { candidateId };
    if (status && status !== 'all') {
      if (status === 'closed') {
        const allApps = await Application.find({ candidateId }).select('jobId').lean();
        const allJobIds = [...new Set(allApps.map(a => String(a.jobId)))];
        const closedJobs = await Job.find({ _id: { $in: allJobIds }, status: 'closed' }).select('_id').lean();
        filter.jobId = { $in: closedJobs.map(j => j._id) };
      } else {
        filter.status = status;
      }
    }

    const total = await Application.countDocuments(filter);
    const applications = await Application.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
    const jobIds = applications.map(a => a.jobId);
    const jobs = await Job.find({ _id: { $in: jobIds } }).lean();
    const jobMap = new Map(jobs.map(j => [String(j._id), j]));

    const enriched = applications.map(a => ({ ...a, job: jobMap.get(String(a.jobId)) ?? null }));
    return { data: enriched, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async getMyApplication(role: string, candidateId: string, appId: string): Promise<any> {
    if (role !== 'candidate' || !candidateId) throw new ForbiddenError('Candidate role required');
    const application = await Application.findOne({ _id: appId, candidateId }).lean();
    if (!application) throw new NotFoundError('Application');
    const job = await Job.findById(application.jobId).lean();
    return { ...application, job: job ?? null };
  }

  async getJobById(jobId: string): Promise<any> {
    const job = await Job.findById(jobId).lean();
    if (!job) throw new NotFoundError('Job');
    return job;
  }

  async getJobApplicationStats(role: string, jobId: string): Promise<Record<string, number>> {
    if (!['company', 'recruiter', 'admin'].includes(role)) throw new ForbiddenError('Insufficient role');
    const apps = await Application.find({ jobId }).select('status').lean();
    const counts: Record<string, number> = { total: apps.length };
    for (const a of apps) counts[a.status] = (counts[a.status] || 0) + 1;
    return counts;
  }

  async getJobApplications(role: string, jobId: string, query: any): Promise<{ data: any[]; pagination: any }> {
    if (!['company', 'recruiter', 'admin'].includes(role)) throw new ForbiddenError('Insufficient role');

    const { status: statusQ, page: pageQ, limit: limitQ } = query as { status?: string; page?: string; limit?: string };
    const page = Math.max(1, parseInt(pageQ || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(limitQ || '20', 10) || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = { jobId };
    if (statusQ && statusQ !== 'all') filter.status = statusQ;

    const total = await Application.countDocuments(filter);
    const applications = await Application.find(filter).sort({ resumeScore: -1, createdAt: -1 }).skip(skip).limit(limit).lean();

    const candidateIds = applications.map(a => a.candidateId);
    const candidates = await Candidate.find({ _id: { $in: candidateIds } })
      .select('globalAlias name headline experienceYears location photo').lean();
    const candMap = new Map(candidates.map(c => [String(c._id), c]));

    const enriched = applications.map(a => {
      const c = candMap.get(String(a.candidateId));
      return {
        ...a,
        candidate: c ? {
          globalAlias: (c as any).globalAlias || '',
          name: (c as any).name || '',
          headline: (c as any).headline || '',
          experienceYears: (c as any).experienceYears || 0,
          location: (c as any).location || '',
          photo: (c as any).photo || '',
        } : null,
      };
    });

    return { data: enriched, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async updateApplicationStatus(role: string, jobId: string, applicationId: string, status: string): Promise<any> {
    if (!['company', 'recruiter', 'admin'].includes(role)) throw new ForbiddenError('Insufficient role');
    if (!status || !VALID_STATUSES.includes(status)) throw new ValidationError('Invalid status');

    const application = await Application.findOneAndUpdate(
      { _id: applicationId, jobId },
      { status },
      { new: true },
    ).lean();
    if (!application) throw new NotFoundError('Application');
    return application;
  }
}

export default new JobHandler();
