import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, profileAPI } from '../services/api';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  globalAlias: string;
  headline?: string;
  bio?: string;
  location?: string;
  skills: string[];
  experienceYears: number;
  isOpenToWork: boolean;
  trustScore: number;
  experience: any[];
  education: any[];
  projects: any[];
  managerComments: any[];
  profilePhoto?: { filename: string; originalName: string; mimetype: string; size: number };
  coverPhoto?: { filename: string; originalName: string; mimetype: string; size: number };
  profilePhotoUrl?: string | null;
  coverPhotoUrl?: string | null;
  [key: string]: any;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  signup: (name: string, email: string, phone: string, password: string) => Promise<UserProfile>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('gc_candidate_token'));
  const [loading, setLoading] = useState(true);

  const loadProfile = async () => {
    try {
      const meRes: any = await authAPI.me();
      const alias = meRes.data?.alias;
      if (alias) {
        const profileRes: any = await profileAPI.get(alias);
        const p = profileRes.data;
        setUser({
          id: p._id,
          name: p.name,
          email: p.email,
          globalAlias: p.globalAlias,
          headline: p.headline,
          bio: p.bio || '',
          location: p.location || '',
          skills: p.skills || [],
          experienceYears: p.experienceYears || 0,
          isOpenToWork: p.isOpenToWork ?? true,
          trustScore: p.trustScore || 50,
          experience: p.experience || [],
          education: p.education || [],
          projects: p.projects || [],
          managerComments: p.managerComments || [],
          salaryExpectation: p.salaryExpectation || '',
          salaryCurrency: p.salaryCurrency || 'USD',
          noticePeriodDays: p.noticePeriodDays || '',
          preferredLocations: p.preferredLocations || [],
          socialLinks: p.socialLinks || { leetcode: '', linkedin: '', codeforces: '', codechef: '', github: '' },
          profilePhoto: p.profilePhoto || undefined,
          coverPhoto: p.coverPhoto || undefined,
          profilePhotoUrl: p.profilePhotoUrl || null,
          coverPhotoUrl: p.coverPhotoUrl || null,
        });
      }
    } catch {
      localStorage.removeItem('gc_candidate_token');
      setToken(null);
      setUser(null);
    }
  };

  useEffect(() => {
    if (token) {
      loadProfile().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (email: string, password: string): Promise<UserProfile> => {
    const res: any = await authAPI.login({ email, password });
    const { token: authToken, profile } = res.data;
    localStorage.setItem('gc_candidate_token', authToken);
    setToken(authToken);
    const userProfile: UserProfile = {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      globalAlias: profile.globalAlias,
      skills: [],
      experienceYears: 0,
      isOpenToWork: true,
      trustScore: 50,
      experience: [],
      education: [],
      projects: [],
      managerComments: [],
    };
    setUser(userProfile);
    loadProfile();
    return userProfile;
  };

  const signup = async (name: string, email: string, phone: string, password: string): Promise<UserProfile> => {
    const res: any = await authAPI.signup({ name, email, phone, password });
    const { token: authToken, profile } = res.data;
    localStorage.setItem('gc_candidate_token', authToken);
    setToken(authToken);
    const userProfile: UserProfile = {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      globalAlias: profile.globalAlias,
      skills: [],
      experienceYears: 0,
      isOpenToWork: true,
      trustScore: 50,
      experience: [],
      education: [],
      projects: [],
      managerComments: [],
    };
    setUser(userProfile);
    return userProfile;
  };

  const logout = () => {
    localStorage.removeItem('gc_candidate_token');
    setToken(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    await loadProfile();
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, isAuthenticated: !!user, login, signup, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
