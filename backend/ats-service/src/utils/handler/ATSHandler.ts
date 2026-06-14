import mongoose from 'mongoose';
import { ATSRun } from '../../models/ATSRun';
import { Application } from '../../models/Application';
import { Job } from '../../models/Job';
import { Candidate } from '../../models/Candidate';
import { Feedback } from '../../models/Feedback';
import { ForbiddenError, NotFoundError, ValidationError } from '../../middleware/errors';
import { publish, closeAll } from '../sse';

/* ── Weight configuration (total = 100) ── */
const WEIGHTS = {
  skills: 40,
  experience: 20,
  education: 15,
  projects: 15,
  connects: 10,
};

const ATS_THRESHOLD = 70;

/* ── Scoring helpers ── */

function scoreSkills(candidateSkills: string[], requiredSkills: string[]): number {
  if (requiredSkills.length === 0) return WEIGHTS.skills;
  const candSet = new Set(candidateSkills.map(s => s.toLowerCase().trim()));
  const matched = requiredSkills.filter(s => candSet.has(s.toLowerCase().trim()));
  return Math.round((matched.length / requiredSkills.length) * WEIGHTS.skills);
}

function scoreExperience(candidateYears: number, minYears: number, maxYears: number): number {
  if (minYears === 0 && maxYears === 0) return WEIGHTS.experience;
  if (candidateYears >= minYears && candidateYears <= maxYears) return WEIGHTS.experience;
  if (candidateYears > maxYears) return Math.round(WEIGHTS.experience * 0.85);
  // Under-qualified: proportional score
  if (minYears === 0) return WEIGHTS.experience;
  const ratio = candidateYears / minYears;
  return Math.round(Math.min(1, ratio) * WEIGHTS.experience);
}

function scoreEducation(education: any[], jdDescription: string): number {
  if (!education || education.length === 0) return 0;
  const jdLower = jdDescription.toLowerCase();

  let maxScore = 0;
  for (const edu of education) {
    let entryScore = 0;
    const degree = (edu.degree || '').toLowerCase();
    const field = (edu.field || '').toLowerCase();

    // Degree level scoring
    if (degree.includes('phd') || degree.includes('doctorate')) entryScore += 0.5;
    else if (degree.includes('master') || degree.includes('mba') || degree.includes('m.s') || degree.includes('m.tech')) entryScore += 0.4;
    else if (degree.includes('bachelor') || degree.includes('b.s') || degree.includes('b.tech') || degree.includes('b.e')) entryScore += 0.3;
    else entryScore += 0.15;

    // Field relevance: check if field keywords appear in JD
    const fieldWords = field.split(/[\s,]+/).filter((w: string) => w.length > 3);
    const fieldMatches = fieldWords.filter((w: string) => jdLower.includes(w));
    if (fieldWords.length > 0) {
      entryScore += 0.5 * (fieldMatches.length / fieldWords.length);
    } else {
      entryScore += 0.2; // neutral if no field info
    }

    maxScore = Math.max(maxScore, entryScore);
  }

  return Math.round(maxScore * WEIGHTS.education);
}

function scoreProjects(projects: any[], requiredSkills: string[]): number {
  if (!projects || projects.length === 0 || requiredSkills.length === 0) return 0;
  const reqSet = new Set(requiredSkills.map(s => s.toLowerCase().trim()));
  const matchedFromProjects = new Set<string>();

  for (const proj of projects) {
    const projSkills: string[] = (proj.skills || []).map((s: string) => s.toLowerCase().trim());
    for (const s of projSkills) {
      if (reqSet.has(s)) matchedFromProjects.add(s);
    }
  }

  if (reqSet.size === 0) return WEIGHTS.projects;
  const ratio = matchedFromProjects.size / reqSet.size;
  return Math.round(ratio * WEIGHTS.projects);
}

function scoreConnects(feedbacks: any[]): number {
  if (!feedbacks || feedbacks.length === 0) return 0;
  // Look for reviewed connects — higher score for positive reviews
  const reviewed = feedbacks.filter((f: any) => f.status === 'reviewed');
  if (reviewed.length === 0) return Math.round(WEIGHTS.connects * 0.3); // submitted but not reviewed yet

  let totalRating = 0;
  for (const fb of reviewed) {
    const rating = fb.rating || 0;
    if (rating > 0) {
      totalRating += Math.min(rating / 5, 1); // normalize to 0-1
    } else {
      // Has reviewed status, give moderate credit
      totalRating += 0.6;
    }
  }

  const avgRating = totalRating / reviewed.length;
  return Math.round(avgRating * WEIGHTS.connects);
}

/* ── Main handler ── */

class ATSHandler {
  async startRun(role: string, userId: string, jobId: string): Promise<any> {
    if (!['recruiter', 'company', 'admin'].includes(role)) {
      throw new ForbiddenError('Insufficient role to run ATS');
    }

    const job = await Job.findById(jobId).lean();
    if (!job) throw new NotFoundError('Job');

    // Check for an already-running ATS on this job
    const jobOid = new mongoose.Types.ObjectId(jobId);
    const existing = await ATSRun.findOne({ jobId: jobOid, status: 'running' }).lean();
    if (existing) throw new ValidationError('ATS is already running for this job');

    // Get all submitted (unprocessed) applications
    const applications = await Application.find({ jobId: jobOid, status: 'submitted' }).lean();
    if (applications.length === 0) throw new ValidationError('No new applications to process');

    // Create the run record
    const run = await ATSRun.create({
      jobId,
      triggeredBy: userId,
      status: 'running',
      totalApplications: applications.length,
      processed: 0,
      shortlisted: 0,
      rejected: 0,
      results: [],
      startedAt: new Date(),
    });

    // Process asynchronously — don't await
    this.processRun(run._id.toString(), job, applications).catch((err: Error) => {
      console.error('ATS run failed:', err);
      ATSRun.findByIdAndUpdate(run._id, { status: 'failed' }).catch(() => {});
      publish(run._id.toString(), 'error', { message: 'ATS processing failed' });
      closeAll(run._id.toString());
    });

    return { runId: run._id, totalApplications: applications.length };
  }

  private async processRun(runId: string, job: any, applications: any[]): Promise<void> {
    const requiredSkills: string[] = job.requiredSkills || [];
    const jdDescription: string = job.description || '';

    for (let i = 0; i < applications.length; i++) {
      const app = applications[i];

      // Fetch full candidate profile
      const candidate = await Candidate.findById(app.candidateId).lean() as any;
      const candidateName = candidate?.name || 'Unknown';

      // Fetch candidate's connect/feedback data (feedbacks use candidateAlias)
      const candidateAlias = candidate?.globalAlias || '';
      const feedbacks = candidateAlias
        ? await Feedback.find({ candidateAlias }).lean()
        : [];

      // Score each dimension
      const candidateSkills: string[] = (candidate?.skills || []).map((s: any) => String(s));
      const breakdown = {
        skills: scoreSkills(candidateSkills, requiredSkills),
        experience: scoreExperience(candidate?.experienceYears || 0, job.experienceMin || 0, job.experienceMax || 30),
        education: scoreEducation(candidate?.education || [], jdDescription),
        projects: scoreProjects(candidate?.projects || [], requiredSkills),
        connects: scoreConnects(feedbacks),
      };

      const overallScore = breakdown.skills + breakdown.experience + breakdown.education + breakdown.projects + breakdown.connects;
      const decision: 'shortlisted' | 'rejected' = overallScore >= ATS_THRESHOLD ? 'shortlisted' : 'rejected';

      // Compute matched/missing skills for Application update
      const candSet = new Set(candidateSkills.map(s => s.toLowerCase().trim()));
      const matchedSkills = requiredSkills.filter(s => candSet.has(s.toLowerCase().trim()));
      const missingSkills = requiredSkills.filter(s => !candSet.has(s.toLowerCase().trim()));

      // Update Application status + score
      await Application.findByIdAndUpdate(app._id, {
        status: decision,
        resumeScore: overallScore,
        matchedSkills,
        missingSkills,
      });

      const result = {
        applicationId: app._id,
        candidateId: app.candidateId,
        candidateName,
        overallScore,
        breakdown,
        decision,
        processedAt: new Date(),
      };

      // Update ATSRun progress
      await ATSRun.findByIdAndUpdate(runId, {
        $inc: {
          processed: 1,
          shortlisted: decision === 'shortlisted' ? 1 : 0,
          rejected: decision === 'rejected' ? 1 : 0,
        },
        $push: { results: result },
      });

      // Publish SSE event
      publish(runId, 'progress', {
        processed: i + 1,
        total: applications.length,
        result,
      });
    }

    // Mark completed
    await ATSRun.findByIdAndUpdate(runId, {
      status: 'completed',
      completedAt: new Date(),
    });

    publish(runId, 'completed', {
      processed: applications.length,
      total: applications.length,
    });

    closeAll(runId);
  }

  async getRunStatus(role: string, runId: string): Promise<any> {
    if (!['recruiter', 'company', 'admin'].includes(role)) {
      throw new ForbiddenError('Insufficient role');
    }
    const run = await ATSRun.findById(runId).lean();
    if (!run) throw new NotFoundError('ATS Run');
    return run;
  }

  async getRunsForJob(role: string, jobId: string): Promise<any[]> {
    if (!['recruiter', 'company', 'admin'].includes(role)) {
      throw new ForbiddenError('Insufficient role');
    }
    return ATSRun.find({ jobId }).sort({ createdAt: -1 }).lean();
  }
}

export default new ATSHandler();
