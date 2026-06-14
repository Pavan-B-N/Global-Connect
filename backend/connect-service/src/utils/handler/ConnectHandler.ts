import { Employee } from '../../models/Employee';
import { Feedback } from '../../models/Feedback';
import { Company } from '../../models/Company';
import { AuthenticationError, ForbiddenError, NotFoundError, ValidationError } from '../../middleware/errors';

interface UserPayload { sub: string; role: string; companyId?: string; alias?: string }

function parseAuthHeader(authHeader: string | undefined): UserPayload {
  if (!authHeader) throw new AuthenticationError('Unauthorized');
  try {
    const token = authHeader.replace('Bearer ', '');
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
  } catch {
    throw new AuthenticationError('Invalid token');
  }
}

class ConnectHandler {
  // ── Manager / Recruiter endpoints ──

  async getReportees(authHeader: string | undefined): Promise<any[]> {
    const user = parseAuthHeader(authHeader);
    const me = await Employee.findOne({ $or: [{ _id: user.sub }, { candidateId: user.sub }], isActive: true }).lean();
    if (!me) return [];
    return Employee.find({ reportsTo: (me as any)._id.toString(), isActive: true }).lean();
  }

  async getPending(authHeader: string | undefined): Promise<any[]> {
    const user = parseAuthHeader(authHeader);
    const me = await Employee.findOne({ $or: [{ _id: user.sub }, { candidateId: user.sub }], isActive: true }).lean();
    if (!me) return [];

    const reportees = await Employee.find({ reportsTo: (me as any)._id.toString(), isActive: true }).lean();
    const reporteeIds = reportees.map((r: any) => r._id.toString());

    const pending = await Feedback.find({
      fromEmployeeId: { $in: reporteeIds }, initiatedBy: 'candidate', status: 'submitted',
    }).sort({ createdAt: -1 }).lean();

    const aliasPending = await Feedback.find({
      toEmployeeId: (me as any)._id.toString(), initiatedBy: 'candidate', status: 'submitted',
    }).sort({ createdAt: -1 }).lean();

    const allMap = new Map<string, any>();
    [...pending, ...aliasPending].forEach(f => allMap.set(f._id.toString(), f));
    return Array.from(allMap.values());
  }

  async reviewConnect(authHeader: string | undefined, connectId: string, body: any): Promise<any> {
    parseAuthHeader(authHeader);
    const user = parseAuthHeader(authHeader);
    const { managerComment, rating } = body;
    if (!managerComment?.trim()) throw new ValidationError('Manager comment is required');

    const fb = await Feedback.findById(connectId);
    if (!fb) throw new NotFoundError('Connect');
    if (fb.status === 'reviewed') throw new ValidationError('Already reviewed');

    fb.managerComment = managerComment.trim();
    if (rating) fb.rating = Math.min(5, Math.max(1, Number(rating)));
    fb.status = 'reviewed';

    const me = await Employee.findOne({ $or: [{ _id: user.sub }, { candidateId: user.sub }], isActive: true }).lean();
    if (me) {
      fb.toEmployeeId = (me as any)._id.toString();
      fb.toName = (me as any).name || '';
    }

    await fb.save();
    return fb;
  }

  async createDirectFeedback(authHeader: string | undefined, body: any): Promise<any> {
    const user = parseAuthHeader(authHeader);
    const { toEmployeeId, rating, comment, period, type } = body;
    if (!toEmployeeId || !rating || !comment) throw new ValidationError('toEmployeeId, rating, and comment are required');

    const me = await Employee.findOne({ $or: [{ _id: user.sub }, { candidateId: user.sub }], isActive: true }).lean();
    if (!me) throw new ForbiddenError('Employee record not found');

    const target = await Employee.findOne({ _id: toEmployeeId, reportsTo: (me as any)._id.toString(), isActive: true }).lean();
    if (!target) throw new ForbiddenError('You can only give feedback to your direct reports');

    return Feedback.create({
      companyId: user.companyId || '',
      fromEmployeeId: (me as any)._id.toString(),
      fromName: (me as any).name || '',
      toEmployeeId,
      toName: (target as any).name || '',
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment, period: period || '', type: type || 'performance',
      status: 'reviewed', initiatedBy: 'manager',
    });
  }

  async getByMe(authHeader: string | undefined): Promise<any[]> {
    const user = parseAuthHeader(authHeader);
    const me = await Employee.findOne({ $or: [{ _id: user.sub }, { candidateId: user.sub }], isActive: true }).lean();
    if (!me) return [];

    return Feedback.find({
      $or: [
        { fromEmployeeId: (me as any)._id.toString(), initiatedBy: 'manager' },
        { toEmployeeId: (me as any)._id.toString(), initiatedBy: 'candidate', status: 'reviewed' },
      ],
    }).sort({ createdAt: -1 }).lean();
  }

  async getForEmployee(authHeader: string | undefined, employeeId: string): Promise<any[]> {
    parseAuthHeader(authHeader); // just validate auth
    return Feedback.find({ toEmployeeId: employeeId }).sort({ createdAt: -1 }).lean();
  }

  // ── Candidate endpoints ──

  async candidateSubmit(authHeader: string | undefined, body: any): Promise<any> {
    const user = parseAuthHeader(authHeader);
    if (user.role !== 'candidate') throw new ForbiddenError('Candidate role required');

    const { comment, period, type, reflectPast, reflectSetbacks, planFuture, planActions, reflectionPeriod } = body;
    const hasStructured = (reflectPast && reflectPast.length > 0) || reflectSetbacks || (planFuture && planFuture.length > 0) || planActions;
    if (!comment?.trim() && !hasStructured) throw new ValidationError('Connect content is required');

    const empRecord = await Employee.findOne({ candidateId: user.sub, isActive: true }).lean() as any;

    let managerId = '';
    let managerName = '';
    if (empRecord?.reportsTo) {
      managerId = empRecord.reportsTo;
      managerName = empRecord.reportsToName || '';
    }

    return Feedback.create({
      companyId: empRecord?.companyId || '',
      fromEmployeeId: empRecord?._id?.toString() || user.sub,
      fromName: empRecord?.name || user.alias || '',
      toEmployeeId: managerId, toName: managerName,
      rating: 0, comment: (comment || '').trim(),
      period: period || '', type: type || 'performance',
      status: 'submitted', initiatedBy: 'candidate',
      candidateAlias: user.alias || '',
      reflectPast: reflectPast || [],
      reflectSetbacks: (reflectSetbacks || '').trim(),
      planFuture: planFuture || [],
      planActions: (planActions || '').trim(),
      reflectionPeriod: (reflectionPeriod || '').trim(),
    });
  }

  async getMyConnects(authHeader: string | undefined): Promise<any[]> {
    const user = parseAuthHeader(authHeader);
    if (user.role !== 'candidate') throw new ForbiddenError('Candidate role required');

    const empRecord = await Employee.findOne({ candidateId: user.sub, isActive: true }).lean() as any;

    return Feedback.find({
      $or: [
        { candidateAlias: user.alias, initiatedBy: 'candidate' },
        ...(empRecord ? [{ fromEmployeeId: empRecord._id.toString(), initiatedBy: 'candidate' }] : []),
      ],
    }).sort({ createdAt: -1 }).lean();
  }

  async getManagerInfo(authHeader: string | undefined): Promise<any> {
    const user = parseAuthHeader(authHeader);
    if (user.role !== 'candidate') throw new ForbiddenError('Candidate role required');

    const empRecord = await Employee.findOne({ candidateId: user.sub, isActive: true }).lean() as any;
    if (!empRecord?.reportsTo) return null;

    const manager = await Employee.findById(empRecord.reportsTo).lean() as any;

    let companyName = '';
    if (empRecord.companyId) {
      const company = await Company.findById(empRecord.companyId).lean() as any;
      if (company) companyName = company.name || '';
    }

    return manager ? { _id: manager._id, name: manager.name, role: manager.role, companyName } : null;
  }

  async getCandidateConnects(authHeader: string | undefined, alias: string): Promise<any[]> {
    const user = parseAuthHeader(authHeader);
    if (!['recruiter', 'admin'].includes(user.role)) throw new ForbiddenError('Insufficient role');

    return Feedback.find({
      candidateAlias: alias, initiatedBy: 'candidate', status: 'reviewed',
    }).sort({ createdAt: -1 }).lean();
  }

  async getById(authHeader: string | undefined, id: string): Promise<any> {
    parseAuthHeader(authHeader);
    const fb = await Feedback.findById(id).lean();
    if (!fb) throw new NotFoundError('Connect');
    return fb;
  }
}

export default new ConnectHandler();
