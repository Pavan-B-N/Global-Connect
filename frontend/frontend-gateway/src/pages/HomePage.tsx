import { Link } from 'react-router-dom';
import { Building2, User, Briefcase } from 'lucide-react';

export default function HomePage() {

  const portals = [
    {
      icon: <User size={40} />,
      title: 'Candidate Portal',
      description: 'Discover opportunities that match your skills, showcase your verified profile, and land roles at trusted companies worldwide.',
      url: 'http://localhost:3100',
      color: '#14b8a6',
    },
    {
      icon: <Briefcase size={40} />,
      title: 'Recruiter Portal',
      description: 'Source pre-vetted talent with AI-ranked skill matches, streamline your pipeline, and make confident hiring decisions faster.',
      url: 'http://localhost:3101',
      color: '#8b5cf6',
    },
    {
      icon: <Building2 size={40} />,
      title: 'Company Portal',
      description: 'Build your employer brand, manage teams and branches, onboard recruiters, and gain real-time visibility into your hiring funnel.',
      url: 'http://localhost:3102',
      color: '#f59e0b',
    },
  ];

  return (
    <div className="gateway-page">
      <nav className="gateway-nav">
        <Link to="/" className="logo">Global Connect</Link>
        <div className="nav-links">
          <Link to="/about">About Us</Link>
        </div>
      </nav>

      <main className="hero">
        <h1>Global Connect</h1>
        <p className="subtitle">
          Where verified companies, skilled recruiters, and exceptional candidates converge.
          Powered by credential verification and intelligent skill matching — hiring built on trust, not guesswork.
        </p>

        <div className="portal-cards">
          {portals.map((p) => (
            <a
              key={p.title}
              href={p.url}
              className="portal-card"
              style={{ textDecoration: 'none' }}
            >
              <div className="icon" style={{ color: p.color }}>{p.icon}</div>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
            </a>
          ))}
        </div>

        <div className="cta-row" style={{ flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
          <Link to="/about" className="btn btn-outline">
            Learn More
          </Link>
          <p style={{ margin: 0, fontSize: '0.95rem', color: '#94a3b8' }}>
            Ready to bring your company on board?{' '}
            <Link to="/register" style={{ color: '#14b8a6', fontWeight: 600 }}>
              See how to get started
            </Link>
          </p>
        </div>
      </main>

      <footer className="footer">
        &copy; {new Date().getFullYear()} Global Connect — Recruitment reimagined through trust and transparency.
      </footer>
    </div>
  );
}
