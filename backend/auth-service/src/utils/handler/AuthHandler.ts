import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import config from '../../config';
import { Admin } from '../../models/Admin';
import { Candidate } from '../../models/Candidate';
import { Company } from '../../models/Company';
import { Recruiter } from '../../models/Recruiter';
import { Employee } from '../../models/Employee';
import { AuthenticationError, ForbiddenError, NotFoundError, ValidationError } from '../../middleware/errors';
import { AuthRole, JwtClaims } from '../../types/auth';

interface LoginCandidateInput {
  email: string;
  password: string;
}

interface SignupCandidateInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

interface LoginCompanyInput {
  companyAlias: string;
  password: string;
}

interface LoginRecruiterInput {
  companyAlias: string;
  companyEmail: string;
  password: string;
}

interface LoginAdminInput {
  email: string;
  password: string;
}

interface AuthResult {
  token: string;
  role: AuthRole;
  profile: Record<string, unknown>;
  requirePasswordReset?: boolean;
}

class AuthHandler {
  private createToken(claims: JwtClaims): string {
    const options: SignOptions = { expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'] };
    return jwt.sign(claims, config.jwt.secret, options);
  }

  private buildCandidateAlias(name: string): string {
    const normalized = name.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, '_');
    const suffix = uuidv4().replace(/-/g, '').slice(0, 4);
    return `${normalized}_gc${suffix}`;
  }

  async signupCandidate(input: SignupCandidateInput): Promise<AuthResult> {
    const email = input.email?.toLowerCase().trim();
    const name = input.name?.trim();
    const phone = input.phone?.trim() || '';

    if (!email || !name || !phone || !input.password) {
      throw new ValidationError('name, email, phone, and password are required');
    }

    if (input.password.length < 8) {
      throw new ValidationError('password must be at least 8 characters');
    }

    const existing = await Candidate.findOne({ email }).lean();
    if (existing) {
      throw new ValidationError('email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const globalAlias = this.buildCandidateAlias(name);
    const candidate = await Candidate.create({
      name,
      email,
      phone,
      passwordHash,
      globalAlias
    });

    const token = this.createToken({
      sub: String(candidate._id),
      role: 'candidate',
      alias: candidate.globalAlias
    });

    return {
      token,
      role: 'candidate',
      profile: {
        id: String(candidate._id),
        name: candidate.name,
        email: candidate.email,
        globalAlias: candidate.globalAlias
      }
    };
  }

  async loginCandidate(input: LoginCandidateInput): Promise<AuthResult> {
    const email = input.email?.toLowerCase().trim();
    if (!email || !input.password) {
      throw new ValidationError('email and password are required');
    }

    const candidate = await Candidate.findOne({ email });
    if (!candidate) {
      throw new AuthenticationError('invalid credentials');
    }

    if (candidate.isBlocked || !candidate.isActive) {
      throw new ForbiddenError('candidate account is blocked or inactive');
    }

    const isValid = await bcrypt.compare(input.password, candidate.passwordHash);
    if (!isValid) {
      throw new AuthenticationError('invalid credentials');
    }

    const token = this.createToken({
      sub: String(candidate._id),
      role: 'candidate',
      alias: candidate.globalAlias
    });

    return {
      token,
      role: 'candidate',
      profile: {
        id: String(candidate._id),
        name: candidate.name,
        email: candidate.email,
        globalAlias: candidate.globalAlias
      }
    };
  }

  async loginCompany(input: LoginCompanyInput): Promise<AuthResult> {
    const companyAlias = input.companyAlias?.toLowerCase().trim();
    if (!companyAlias || !input.password) {
      throw new ValidationError('companyAlias and password are required');
    }

    const company = await Company.findOne({ companyAlias });
    if (!company) {
      throw new AuthenticationError('invalid credentials');
    }

    if (!company.isVerified || company.isBlocked) {
      throw new ForbiddenError('company is not allowed to login');
    }

    const isValid = await bcrypt.compare(input.password, company.passwordHash);
    if (!isValid) {
      throw new AuthenticationError('invalid credentials');
    }

    const token = this.createToken({
      sub: String(company._id),
      role: 'company',
      companyId: String(company._id),
      alias: company.companyAlias
    });

    return {
      token,
      role: 'company',
      requirePasswordReset: !company.isPasswordReset,
      profile: {
        id: String(company._id),
        name: company.name,
        companyAlias: company.companyAlias
      }
    };
  }

  async resetCompanyPassword(companyId: string, currentPassword: string, newPassword: string): Promise<{ success: boolean }> {
    if (!currentPassword || !newPassword) {
      throw new ValidationError('currentPassword and newPassword are required');
    }
    if (newPassword.length < 8) {
      throw new ValidationError('New password must be at least 8 characters');
    }

    const company = await Company.findById(companyId);
    if (!company) {
      throw new AuthenticationError('invalid credentials');
    }

    const isValid = await bcrypt.compare(currentPassword, company.passwordHash);
    if (!isValid) {
      throw new AuthenticationError('Current password is incorrect');
    }

    company.passwordHash = await bcrypt.hash(newPassword, 12);
    company.isPasswordReset = true;
    await company.save();

    return { success: true };
  }

  async loginRecruiter(input: LoginRecruiterInput): Promise<AuthResult> {
    const companyAlias = input.companyAlias?.toLowerCase().trim();
    const companyEmail = input.companyEmail?.toLowerCase().trim();

    if (!companyAlias || !companyEmail || !input.password) {
      throw new ValidationError('companyAlias, companyEmail, and password are required');
    }

    // Find company by alias
    const company = await Company.findOne({ companyAlias }).lean();
    if (!company || company.isBlocked || !company.isVerified) {
      throw new AuthenticationError('company not found or not accessible');
    }

    // Find employee by companyEmail in that company
    const employee = await Employee.findOne({ companyId: String(company._id), companyEmail, isActive: true }).lean();
    if (!employee) {
      throw new AuthenticationError('invalid credentials');
    }

    // Check employee has recruiter access
    if (!employee.accessRoles || !employee.accessRoles.includes('recruiter')) {
      throw new ForbiddenError('you do not have recruiter access');
    }

    // Authenticate via linked candidate account
    if (!employee.candidateId) {
      throw new AuthenticationError('no candidate account linked');
    }

    const candidate = await Candidate.findById(employee.candidateId);
    if (!candidate) {
      throw new AuthenticationError('linked candidate account not found');
    }

    if (candidate.isBlocked || !candidate.isActive) {
      throw new ForbiddenError('candidate account is blocked or inactive');
    }

    const isValid = await bcrypt.compare(input.password, candidate.passwordHash);
    if (!isValid) {
      throw new AuthenticationError('invalid credentials');
    }

    const token = this.createToken({
      sub: String(employee._id),
      role: 'recruiter',
      companyId: String(company._id),
      alias: employee.candidateAlias
    });

    return {
      token,
      role: 'recruiter',
      profile: {
        id: String(employee._id),
        candidateAlias: employee.candidateAlias,
        companyAlias: company.companyAlias,
        companyId: String(company._id),
        name: employee.name,
        email: employee.companyEmail,
        teamName: '',
        title: ''
      }
    };
  }

  async loginAdmin(input: LoginAdminInput): Promise<AuthResult> {
    const email = input.email?.toLowerCase().trim();
    if (!email || !input.password) {
      throw new ValidationError('email and password are required');
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
      throw new AuthenticationError('invalid credentials');
    }

    const isValid = await bcrypt.compare(input.password, admin.passwordHash);
    if (!isValid) {
      throw new AuthenticationError('invalid credentials');
    }

    const token = this.createToken({
      sub: String(admin._id),
      role: 'admin',
      alias: admin.email
    });

    return {
      token,
      role: 'admin',
      profile: {
        id: String(admin._id),
        name: admin.name,
        email: admin.email
      }
    };
  }

  decodeToken(token: string): JwtClaims {
    const decoded = jwt.verify(token, config.jwt.secret) as JwtClaims;
    return decoded;
  }

  async verifyCompany(alias: string): Promise<{ name: string; companyAlias: string }> {
    if (!alias) throw new ValidationError('alias is required');
    const normalized = alias.toLowerCase().trim();
    const company = await Company.findOne({ companyAlias: normalized }).select('name companyAlias isVerified isBlocked').lean();
    if (!company || !company.isVerified || company.isBlocked) throw new NotFoundError('Company');
    return { name: company.name, companyAlias: company.companyAlias };
  }

  async getMe(authHeader: string | undefined): Promise<JwtClaims> {
    if (!authHeader?.startsWith('Bearer ')) {
      throw new ValidationError('missing authorization bearer token');
    }
    const token = authHeader.replace('Bearer ', '');
    const claims = this.decodeToken(token);

    if (claims.role === 'company' && claims.companyId) {
      const company = await Company.findById(claims.companyId).select('isBlocked').lean();
      if (company?.isBlocked) throw new ForbiddenError('company is blocked');
    } else if (claims.role === 'recruiter') {
      const recruiter = await Recruiter.findById(claims.sub).select('isBlocked').lean();
      if (recruiter?.isBlocked) throw new ForbiddenError('account is blocked');
      if (recruiter) {
        const company = await Company.findById((recruiter as any).companyId).select('isBlocked').lean();
        if (company?.isBlocked) throw new ForbiddenError('company is blocked');
      }
    } else if (claims.role === 'candidate') {
      const candidate = await Candidate.findById(claims.sub).select('isBlocked').lean();
      if (candidate?.isBlocked) throw new ForbiddenError('account is blocked');
    }

    return claims;
  }
}

export default new AuthHandler();
