import { Link } from 'react-router-dom';
import { Shield, Users, Building2, CheckCircle, BarChart3, Globe } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="gateway-page">
      <nav className="gateway-nav">
        <Link to="/" className="logo">Global Connect</Link>
        <div className="nav-links">
          <Link to="/about">About Us</Link>
        </div>
      </nav>

      <div className="about-page">
        <h1>Who We Are</h1>
        <p>
          Global Connect is a recruitment ecosystem built on one principle: every hire should start with trust.
          We bring together verified companies, credentialed recruiters, and skilled candidates in a transparent
          marketplace where identities are validated, skills are matched intelligently, and every interaction
          leaves a verifiable trail.
        </p>

        <h2>What We Do</h2>
        <p>
          We provide the complete hiring infrastructure — from company onboarding and document verification
          to AI-driven candidate-job matching and structured feedback loops. Whether you're a startup making
          your first hire or an enterprise scaling across regions, Global Connect ensures every step of your
          pipeline is accountable, efficient, and fraud-free.
        </p>

        <div className="features-grid">
          <div className="feature-card">
            <Shield size={28} style={{ color: '#14b8a6', marginBottom: 8 }} />
            <h3>Verified Companies</h3>
            <p>Every organization undergoes rigorous document and identity verification before going live. Registration numbers, legal documents, and business details are validated by our admin team — so candidates always know who they're applying to.</p>
          </div>
          <div className="feature-card">
            <Users size={28} style={{ color: '#8b5cf6', marginBottom: 8 }} />
            <h3>Credentialed Recruiters</h3>
            <p>Recruiters are onboarded by their verified parent company with domain-validated emails. Each one is tied to a specific team and branch, ensuring full accountability in the hiring process.</p>
          </div>
          <div className="feature-card">
            <BarChart3 size={28} style={{ color: '#f59e0b', marginBottom: 8 }} />
            <h3>Intelligent Skill Matching</h3>
            <p>Our matching engine scores every application against job requirements — factoring in skills, experience depth, and role fit — so recruiters see the strongest candidates first.</p>
          </div>
          <div className="feature-card">
            <CheckCircle size={28} style={{ color: '#10b981', marginBottom: 8 }} />
            <h3>Structured Feedback & Trust Scores</h3>
            <p>Recruiters and managers leave verified reviews on candidates they've worked with, building a portable trust score that rewards consistency and professionalism.</p>
          </div>
          <div className="feature-card">
            <Building2 size={28} style={{ color: '#ef4444', marginBottom: 8 }} />
            <h3>Rich Company Profiles</h3>
            <p>Companies showcase their branches, teams, office photos, and culture — giving candidates a genuine window into where they might work before they ever apply.</p>
          </div>
          <div className="feature-card">
            <Globe size={28} style={{ color: '#06b6d4', marginBottom: 8 }} />
            <h3>Global Reach, Local Precision</h3>
            <p>Hire across borders with multi-branch support, location-aware search, and remote-friendly job listings. Your next great hire could be anywhere.</p>
          </div>
        </div>

        <h2>How It Works</h2>
        <ul>
          <li><strong>Companies</strong> register and submit verification documents. Our admin team reviews credentials, validates legitimacy, and grants platform access.</li>
          <li>Once approved, companies set up their organizational structure — <strong>branches</strong>, <strong>teams</strong>, and <strong>departments</strong> — then onboard recruiters with verified company-domain emails.</li>
          <li><strong>Recruiters</strong> publish job listings with detailed skill requirements, review AI-ranked applicants, and manage the full hiring pipeline from shortlist to offer.</li>
          <li><strong>Candidates</strong> build rich profiles with skills, experience, and projects — then apply to roles where the platform shows their match score upfront.</li>
          <li>Every interaction — applications, feedback, reviews — is tracked and tied to verified identities, creating an ecosystem where trust compounds over time.</li>
        </ul>

        <div className="cta-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '1.25rem', marginTop: '2rem' }}>
          <Link to="/" className="btn btn-outline">Back to Home</Link>
          <p style={{ margin: 0, fontSize: '0.95rem', color: '#94a3b8' }}>
            Ready to bring your company on board?{' '}
            <Link to="/register" style={{ color: '#14b8a6', fontWeight: 600 }}>
              See how to get started
            </Link>
          </p>
        </div>
      </div>

      <footer className="footer">
        &copy; {new Date().getFullYear()} Global Connect — Recruitment reimagined through trust and transparency.
      </footer>
    </div>
  );
}
