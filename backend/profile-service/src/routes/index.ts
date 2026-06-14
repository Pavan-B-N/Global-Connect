import { Router } from 'express';
import multer from 'multer';
import profileHandler from '../utils/handler/ProfileHandler';
import { ForbiddenError } from '../middleware/errors';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function requireCandidate(req: any): string {
  const role = String(req.headers['x-user-role'] ?? '');
  const userId = String(req.headers['x-user-id'] ?? '');
  if (role !== 'candidate' || !userId) throw new ForbiddenError('Candidate login required');
  return userId;
}

/**
 * GET /healthz — Health check for profile-service
 *
 * @response 200 { success, service }
 */
router.get('/healthz', (_req, res) => {
  res.status(200).json({ success: true, service: 'profile-service' });
});

/**
 * GET /search — Search candidates with filters (recruiter/company/admin only)
 *
 * @query skills, openToWork, minExp, maxExp, location, minSalary, maxSalary, search
 * @response 200 { success, data: Candidate[] }
 */
router.get('/search', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const data = await profileHandler.search(role, req.query);
  res.status(200).json({ success: true, data });
});

/**
 * GET /:globalAlias — Get full public profile by alias
 *
 * @param globalAlias Candidate's unique alias
 * @response 200 { success, data: Candidate }
 */
router.get('/:globalAlias', async (req, res) => {
  const data = await profileHandler.getByAlias(req.params.globalAlias);
  res.status(200).json({ success: true, data });
});

/**
 * PUT /me — Update basic profile fields (candidate only)
 *
 * @body { headline, bio, location, skills, preferredLocations, salaryExpectation, socialLinks, ... }
 * @response 200 { success, data: Candidate }
 */
router.put('/me', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.updateProfile(userId, req.body);
  res.status(200).json({ success: true, data });
});

/**
 * PATCH /me/open-to-work — Toggle open-to-work status (candidate only)
 *
 * @body { isOpenToWork: boolean }
 * @response 200 { success, data: { globalAlias, name, isOpenToWork } }
 */
router.patch('/me/open-to-work', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.toggleOpenToWork(userId, req.body.isOpenToWork);
  res.status(200).json({ success: true, data });
});

/**
 * PATCH /me/name — Update candidate display name
 *
 * @body { name: string }
 * @response 200 { success, data: Candidate }
 */
router.patch('/me/name', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.updateName(userId, req.body.name);
  res.status(200).json({ success: true, data });
});

/**
 * POST /me/experience — Add a work experience entry (candidate only)
 *
 * @body { company, title, startDate, endDate?, current?, description? }
 * @response 201 { success, data: Candidate }
 */
router.post('/me/experience', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.addExperience(userId, req.body);
  res.status(201).json({ success: true, data });
});

/**
 * PATCH /me/experience/:expId — Edit a work experience entry
 *
 * @param expId Experience subdocument ID
 * @response 200 { success, data: Candidate }
 */
router.patch('/me/experience/:expId', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.updateExperience(userId, req.params.expId, req.body);
  res.json({ success: true, data });
});

/**
 * DELETE /me/experience/:expId — Remove a work experience entry
 *
 * @param expId Experience subdocument ID
 * @response 200 { success, data: Candidate }
 */
router.delete('/me/experience/:expId', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.deleteExperience(userId, req.params.expId);
  res.json({ success: true, data });
});

/**
 * POST /me/education — Add an education entry (candidate only)
 *
 * @body { school, degree, field, startDate, endDate? }
 * @response 201 { success, data: Candidate }
 */
router.post('/me/education', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.addEducation(userId, req.body);
  res.status(201).json({ success: true, data });
});

/**
 * PATCH /me/education/:eduId — Edit an education entry
 *
 * @param eduId Education subdocument ID
 * @response 200 { success, data: Candidate }
 */
router.patch('/me/education/:eduId', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.updateEducation(userId, req.params.eduId, req.body);
  res.json({ success: true, data });
});

/**
 * DELETE /me/education/:eduId — Remove an education entry
 *
 * @param eduId Education subdocument ID
 * @response 200 { success, data: Candidate }
 */
router.delete('/me/education/:eduId', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.deleteEducation(userId, req.params.eduId);
  res.json({ success: true, data });
});

/**
 * POST /me/projects — Add a project entry (candidate only)
 *
 * @body { name, description, url?, technologies? }
 * @response 201 { success, data: Candidate }
 */
router.post('/me/projects', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.addProject(userId, req.body);
  res.status(201).json({ success: true, data });
});

/**
 * PATCH /me/projects/:projId — Edit a project entry
 *
 * @param projId Project subdocument ID
 * @response 200 { success, data: Candidate }
 */
router.patch('/me/projects/:projId', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.updateProject(userId, req.params.projId, req.body);
  res.json({ success: true, data });
});

/**
 * DELETE /me/projects/:projId — Remove a project entry
 *
 * @param projId Project subdocument ID
 * @response 200 { success, data: Candidate }
 */
router.delete('/me/projects/:projId', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.deleteProject(userId, req.params.projId);
  res.json({ success: true, data });
});

/**
 * POST /:globalAlias/comments — Add a recruiter comment on a candidate profile
 *
 * @param globalAlias Candidate alias
 * @body { authorName, rating, comment, relationship?, companyName? }
 * @response 201 { success, data: RecruiterComment[] }
 */
router.post('/:globalAlias/comments', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  const authorId = String(req.headers['x-user-id'] ?? '');
  const data = await profileHandler.addComment(req.params.globalAlias, authorId, role, req.body);
  res.status(201).json({ success: true, data });
});

/**
 * GET /:globalAlias/comments — List all recruiter comments for a candidate
 *
 * @param globalAlias Candidate alias
 * @response 200 { success, data: RecruiterComment[] }
 */
router.get('/:globalAlias/comments', async (req, res) => {
  const data = await profileHandler.getComments(req.params.globalAlias);
  res.json({ success: true, data });
});

/**
 * POST /me/photo — Upload or replace profile photo (candidate only)
 *
 * @body multipart/form-data field "photo" (JPEG/PNG/WebP, max 10MB)
 * @response 200 { success, data: Candidate }
 */
router.post('/me/photo', upload.single('photo'), async (req: any, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.uploadPhoto(userId, req.file);
  res.json({ success: true, data });
});

/**
 * DELETE /me/photo — Remove profile photo (candidate only)
 *
 * @response 200 { success, data: Candidate }
 */
router.delete('/me/photo', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.deletePhoto(userId);
  res.json({ success: true, data });
});

/**
 * POST /me/cover — Upload or replace cover photo (candidate only)
 *
 * @body multipart/form-data field "cover" (JPEG/PNG/WebP, max 10MB)
 * @response 200 { success, data: Candidate }
 */
router.post('/me/cover', upload.single('cover'), async (req: any, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.uploadCover(userId, req.file);
  res.json({ success: true, data });
});

/**
 * DELETE /me/cover — Remove cover photo (candidate only)
 *
 * @response 200 { success, data: Candidate }
 */
router.delete('/me/cover', async (req, res) => {
  const userId = requireCandidate(req);
  const data = await profileHandler.deleteCover(userId);
  res.json({ success: true, data });
});

export default router;
