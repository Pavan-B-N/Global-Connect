import { Router, Request, Response } from 'express';
import { upload } from '../middleware/upload';
import publicHandler from '../utils/handler/PublicHandler';
import adminHandler from '../utils/handler/AdminHandler';
import companyHandler from '../utils/handler/CompanyHandler';

const router = Router();

/* ── Helpers ── */

function adminOnly(req: Request, res: Response): boolean {
  if (String(req.headers['x-user-role'] ?? '') !== 'admin') {
    res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Admin role required' } });
    return true;
  }
  return false;
}

function companyOnly(req: Request, res: Response): string | null {
  const role = String(req.headers['x-user-role'] ?? '');
  const userId = String(req.headers['x-user-id'] ?? '');
  if (role !== 'company' || !userId) {
    res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Company role required' } });
    return null;
  }
  return userId;
}

function sendResult(res: Response, result: any, fallbackStatus = 200) {
  if (result?.error) return res.status(result.status).json({ success: false, error: result.error });
  return res.status(result?.status ?? fallbackStatus).json({ success: true, data: result?.data ?? result });
}

/* ═══════════════════════════════════════════
   HEALTH
   ═══════════════════════════════════════════ */

/**
 * GET /healthz — Health check for admin-service
 *
 * @response 200 { success, service }
 */
router.get('/healthz', (_req, res) => {
  res.json({ success: true, service: 'admin-service' });
});

/* ═══════════════════════════════════════════
   LIGHTWEIGHT ENDPOINTS (auth via gateway JWT)
   ═══════════════════════════════════════════ */

/**
 * GET /check-alias/:alias — Check if a company alias is available
 *
 * @param alias Company alias to check
 * @response 200 { success, data: { available: boolean, reason? } }
 */
router.get('/check-alias/:alias', async (req, res) => {
  const result = await publicHandler.checkAlias(req.params.alias);
  res.json({ success: true, data: result });
});

/**
 * POST /register-company — Register a new company with documents
 *
 * @body multipart/form-data { name, industry, domain, contactEmail, registrationNumber, documents[], ... }
 * @response 201 { success, data: { companyId, message } }
 */
router.post('/register-company', upload.array('documents', 10), async (req: any, res) => {
  const result = await publicHandler.registerCompany(req.body, req.files || []);
  sendResult(res, result);
});

/**
 * GET /info/company/:companyId — Company info for candidates
 *
 * @param companyId Company document ID
 * @response 200 { success, data: Company } with enriched photo URLs
 */
router.get('/info/company/:companyId', async (req, res) => {
  const data = await publicHandler.getPublicCompany(req.params.companyId);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * GET /info/recruiter/:recruiterId — Recruiter info for candidates
 *
 * @param recruiterId Recruiter document ID
 * @response 200 { success, data: { name, title, about, teamName, teamSize } }
 */
router.get('/info/recruiter/:recruiterId', async (req, res) => {
  const data = await publicHandler.getPublicRecruiter(req.params.recruiterId);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Recruiter not found' } }); return; }
  res.json({ success: true, data });
});

/* ═══════════════════════════════════════════
   ADMIN — STATS & COMPANY CRUD
   ═══════════════════════════════════════════ */

/**
 * GET /stats — Admin dashboard statistics
 *
 * @response 200 { success, data: { totalCompanies, verifiedCompanies, pendingCompanies, rejectedCompanies, totalRecruiters, totalJobs } }
 */
router.get('/stats', async (req, res) => {
  if (adminOnly(req, res)) return;
  const data = await adminHandler.getStats();
  res.json({ success: true, data });
});

/**
 * GET /companies — Admin: list all companies
 *
 * @response 200 { success, data: Company[] }
 */
router.get('/companies', async (req, res) => {
  if (adminOnly(req, res)) return;
  const data = await adminHandler.listCompanies();
  res.json({ success: true, data });
});

/**
 * GET /companies/:id — Admin: get company overview with stats
 *
 * @param id Company document ID
 * @response 200 { success, data: Company } with recruiterCount, jobCount, docCount, branchCount, photoCount
 */
router.get('/companies/:id', async (req, res) => {
  if (adminOnly(req, res)) return;
  const data = await adminHandler.getCompany(req.params.id);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * GET /companies/:id/branches — Admin: get company branches
 */
router.get('/companies/:id/branches', async (req, res) => {
  if (adminOnly(req, res)) return;
  const data = await adminHandler.getCompanyBranches(req.params.id);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * GET /companies/:id/documents — Admin: get company documents list
 */
router.get('/companies/:id/documents', async (req, res) => {
  if (adminOnly(req, res)) return;
  const data = await adminHandler.getCompanyDocuments(req.params.id);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * GET /companies/:id/verification — Admin: get verification status & history
 */
router.get('/companies/:id/verification', async (req, res) => {
  if (adminOnly(req, res)) return;
  const data = await adminHandler.getCompanyVerification(req.params.id);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * POST /companies — Admin: create a company with documents, thumbnail, and photos
 *
 * @body multipart/form-data { companyAlias, name, industry, domain, documents[], thumbnail?, photos[]?, ... }
 * @response 201 { success, data: { companyId, companyAlias, contactEmail, tempPassword } }
 */
router.post('/companies', upload.fields([
  { name: 'documents', maxCount: 10 },
  { name: 'thumbnail', maxCount: 1 },
  { name: 'photos', maxCount: 10 },
]), async (req: any, res) => {
  if (adminOnly(req, res)) return;
  const result = await adminHandler.createCompany(req.body, req.files || {}, String(req.headers['x-user-alias'] || req.headers['x-user-id'] || 'system'));
  sendResult(res, result);
});

/**
 * PATCH /companies/:id — Admin: update company details
 *
 * @param id Company document ID
 * @body Partial { name, industry, domain, description, foundedYear, ... }
 * @response 200 { success, data: Company }
 */
router.patch('/companies/:id', async (req, res) => {
  if (adminOnly(req, res)) return;
  const data = await adminHandler.updateCompany(req.params.id, req.body);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * POST /companies/:id/documents — Admin: upload documents for a company
 *
 * @param id Company document ID
 * @body multipart/form-data { documents[], category }
 * @response 200 { success, data: Document[] }
 */
router.post('/companies/:id/documents', upload.array('documents', 10), async (req: any, res) => {
  if (adminOnly(req, res)) return;
  const result = await adminHandler.uploadDocuments(req.params.id, req.files || [], req.body.category);
  sendResult(res, result);
});

/**
 * GET /companies/:id/documents/:docId/download — Download a company document (admin/company)
 *
 * @param id Company document ID
 * @param docId Document sub-document ID
 * @response 200 binary file stream
 */
router.get('/companies/:id/documents/:docId/download', async (req, res) => {
  const role = String(req.headers['x-user-role'] ?? '');
  if (!['admin', 'company'].includes(role)) { res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Access denied' } }); return; }
  const result = await adminHandler.downloadDocument(req.params.id, req.params.docId);
  if (result.error) { res.status(result.status!).json({ success: false, error: result.error }); return; }
  res.setHeader('Content-Disposition', 'inline; filename="' + result.originalName + '"');
  res.setHeader('Content-Type', result.mimetype || 'application/octet-stream');
  result.stream!.pipe(res);
});

/**
 * DELETE /companies/:id/documents/:docId — Admin: delete a company document
 *
 * @param id Company document ID
 * @param docId Document sub-document ID
 * @response 200 { success, data: { deleted: true } }
 */
router.delete('/companies/:id/documents/:docId', async (req, res) => {
  if (adminOnly(req, res)) return;
  const result = await adminHandler.deleteDocument(req.params.id, req.params.docId);
  sendResult(res, result);
});

/**
 * PATCH /companies/:id/verification — Admin: transition company verification status
 *
 * @param id Company document ID
 * @body { status: 'pending_review' | 'verification_in_progress' | 'verified' | 'rejected', notes? }
 * @response 200 { success, data: Company }
 */
router.patch('/companies/:id/verification', async (req, res) => {
  if (adminOnly(req, res)) return;
  const result = await adminHandler.updateVerification(
    req.params.id, req.body.status, req.body.notes,
    String(req.headers['x-user-alias'] || req.headers['x-user-id'] || 'system'), String(req.headers['x-user-role'] || 'admin'),
  );
  sendResult(res, result);
});

/**
 * PATCH /companies/:id/toggle-block — Admin: block/unblock a company
 *
 * @param id Company document ID
 * @response 200 { success, data: { _id, isBlocked } }
 */
router.patch('/companies/:id/toggle-block', async (req, res) => {
  if (adminOnly(req, res)) return;
  const data = await adminHandler.toggleBlock(
    req.params.id, String(req.headers['x-user-alias'] || req.headers['x-user-id'] || 'system'), String(req.headers['x-user-role'] || 'admin'),
  );
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * PATCH /companies/:id/branches/:branchId/set-primary — Admin: set a branch as primary
 *
 * @param id Company document ID
 * @param branchId Branch sub-document ID
 * @response 200 { success, data: Branch[] }
 */
router.patch('/companies/:id/branches/:branchId/set-primary', async (req, res) => {
  if (adminOnly(req, res)) return;
  const result = await adminHandler.setBranchPrimary(req.params.id, req.params.branchId);
  sendResult(res, result);
});

/**
 * GET /photos/:folder/:companyId/:filename — Serve a company/branch photo by path
 *
 * @param folder Storage folder name (photos, thumbnails, branch-photos)
 * @param companyId Company document ID
 * @param filename Photo filename
 * @response 200 binary image stream
 */
router.get('/photos/:folder/:companyId/:filename', async (req, res) => {
  try {
    const stream = await adminHandler.servePhoto(req.params.folder, req.params.companyId, req.params.filename);
    stream.pipe(res);
  } catch {
    res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Photo not found' } });
  }
});

/* ═══════════════════════════════════════════
   COMPANY SELF-SERVICE
   ═══════════════════════════════════════════ */

/**
 * GET /company/profile — Company: get own profile with recruiters and jobs
 *
 * @response 200 { success, data: Company } with recruiters[], jobs[], counts
 */
router.get('/company/profile', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const data = await companyHandler.getProfile(companyId);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * POST /company/photos — Company: upload own photos (max 10 total)
 *
 * @body multipart/form-data { photos[], captions[]? }
 * @response 200 { success, data: Photo[] }
 */
router.post('/company/photos', upload.array('photos', 10), async (req: any, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const captions = req.body.captions ? (Array.isArray(req.body.captions) ? req.body.captions : [req.body.captions]) : [];
  const result = await companyHandler.uploadPhotos(companyId, req.files || [], captions);
  sendResult(res, result);
});

/**
 * GET /company/teams — Company: list own teams
 *
 * @response 200 { success, data: Team[] }
 */
router.get('/company/teams', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const data = await companyHandler.listTeams(companyId);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Company not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * POST /company/teams — Company: create a team
 *
 * @body { name, description?, department? }
 * @response 201 { success, data: Team[] }
 */
router.post('/company/teams', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.createTeam(companyId, req.body);
  sendResult(res, result);
});

/**
 * PATCH /company/teams/:teamId — Company: update a team
 *
 * @param teamId Team sub-document ID
 * @body Partial { name, description, department }
 * @response 200 { success, data: Team[] }
 */
router.patch('/company/teams/:teamId', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.updateTeam(companyId, req.params.teamId, req.body);
  sendResult(res, result);
});

/**
 * DELETE /company/teams/:teamId — Company: delete a team
 *
 * @param teamId Team sub-document ID
 * @response 200 { success, data: Team[] }
 */
router.delete('/company/teams/:teamId', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.deleteTeam(companyId, req.params.teamId);
  sendResult(res, result);
});

/**
 * POST /company/recruiters — Company: grant recruiter access to an employee
 *
 * @body { employeeId }
 * @response 200 { success, data: { employeeId, name, companyEmail, accessRoles } }
 * @response 409 Already has recruiter access
 */
router.post('/company/recruiters', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.grantRecruiterAccess(companyId, req.body.employeeId);
  sendResult(res, result);
});

/**
 * GET /company/recruiters — Company: list active employees with recruiter access
 *
 * @response 200 { success, data: Employee[] }
 */
router.get('/company/recruiters', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const data = await companyHandler.listRecruiters(companyId);
  res.json({ success: true, data });
});

/**
 * POST /company/branches — Company: add a new branch (requires verification)
 *
 * @body { name, address?, phone?, email?, isPrimary? }
 * @response 201 { success, data: Branch[] }
 */
router.post('/company/branches', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.addBranch(companyId, req.body);
  sendResult(res, result);
});

/**
 * POST /company/branches/:branchId/photos — Company: upload branch photos (max 10 per branch)
 *
 * @param branchId Branch sub-document ID
 * @body multipart/form-data { photos[] }
 * @response 200 { success, data: Photo[] }
 */
router.post('/company/branches/:branchId/photos', upload.array('photos', 10), async (req: any, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.uploadBranchPhotos(companyId, req.params.branchId, req.files || []);
  sendResult(res, result);
});

/**
 * PATCH /company/branches/:branchId — Company: update branch details
 *
 * @param branchId Branch sub-document ID
 * @body Partial { name, address, phone, email, isPrimary }
 * @response 200 { success, data: Branch }
 */
router.patch('/company/branches/:branchId', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.updateBranch(companyId, req.params.branchId, req.body);
  sendResult(res, result);
});

/**
 * DELETE /company/branches/:branchId/photos/:photoId — Company: delete a branch photo
 *
 * @param branchId Branch sub-document ID
 * @param photoId Photo sub-document ID
 * @response 200 { success, data: Photo[] }
 */
router.delete('/company/branches/:branchId/photos/:photoId', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.deleteBranchPhoto(companyId, req.params.branchId, req.params.photoId);
  sendResult(res, result);
});

/**
 * GET /company/candidates/search — Company: search candidates for employee linking
 *
 * @query q Search term (min 2 chars)
 * @response 200 { success, data: Candidate[] }
 */
router.get('/company/candidates/search', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const data = await companyHandler.searchCandidates(companyId, String(req.query.q || ''));
  res.json({ success: true, data });
});

/**
 * GET /company/employees — Company: list all employees
 *
 * @response 200 { success, data: Employee[] }
 */
router.get('/company/employees', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const data = await companyHandler.listEmployees(companyId);
  res.json({ success: true, data });
});

/**
 * GET /company/employees/search — Company: search employees by name/email/ID
 *
 * @query q Search term (min 2 chars)
 * @response 200 { success, data: Employee[] }
 */
router.get('/company/employees/search', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const data = await companyHandler.searchEmployees(companyId, String(req.query.q || ''));
  res.json({ success: true, data });
});

/**
 * POST /company/employees — Company: add an employee linked to a candidate account
 *
 * @body { candidateId, candidateAlias, name, email, role?, department?, teamId?, branchId?, ... }
 * @response 201 { success, data: Employee }
 * @response 409 Duplicate employee
 */
router.post('/company/employees', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const result = await companyHandler.createEmployee(companyId, req.body);
  sendResult(res, result);
});

/**
 * PATCH /company/employees/:id — Company: update an employee
 *
 * @param id Employee document ID
 * @body Partial { name, email, role, department, isActive, ... }
 * @response 200 { success, data: Employee }
 */
router.patch('/company/employees/:id', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const data = await companyHandler.updateEmployee(companyId, req.params.id, req.body);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Employee not found' } }); return; }
  res.json({ success: true, data });
});

/**
 * DELETE /company/employees/:id — Company: delete an employee
 *
 * @param id Employee document ID
 * @response 200 { success, data: { deleted: true } }
 */
router.delete('/company/employees/:id', async (req, res) => {
  const companyId = companyOnly(req, res); if (!companyId) return;
  const data = await companyHandler.deleteEmployee(companyId, req.params.id);
  if (!data) { res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Employee not found' } }); return; }
  res.json({ success: true, data: { deleted: true } });
});

export default router;
