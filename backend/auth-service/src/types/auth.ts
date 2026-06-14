export type AuthRole = 'admin' | 'company' | 'recruiter' | 'candidate';

export interface JwtClaims {
  sub: string;
  role: AuthRole;
  companyId?: string;
  alias?: string;
}
