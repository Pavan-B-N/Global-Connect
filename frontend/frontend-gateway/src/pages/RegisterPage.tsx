import { Link } from 'react-router-dom';
import { FileText, Mail, Clock, CheckCircle } from 'lucide-react';

export default function RegisterPage() {
  return (
    <div className="gateway-page">
      <nav className="gateway-nav">
        <Link to="/" className="logo">Global Connect</Link>
        <div className="nav-links">
          <Link to="/about">About Us</Link>
        </div>
      </nav>

      <div className="about-page">
        <h1>Register Your Company</h1>
        <p>
          Getting your company on Global Connect is straightforward. Follow the steps below,
          send us the required details, and our admin team will take it from there.
        </p>

        <div className="features-grid" style={{ gridTemplateColumns: '1fr', maxWidth: '720px', margin: '2rem auto' }}>
          <div className="feature-card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <FileText size={28} style={{ color: '#14b8a6', flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3>Step 1 — Prepare Your Documents</h3>
              <p style={{ margin: 0 }}>Gather the following before you reach out:</p>
              <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem', lineHeight: 1.8 }}>
                <li>Company legal name and registration number</li>
                <li>Official business email domain (e.g. <code>@yourcompany.com</code>)</li>
                <li>Company address and primary branch details</li>
                <li>Contact person name, role, and phone number</li>
                <li>Business registration certificate or incorporation document (PDF/image)</li>
                <li>Company logo (optional, PNG/JPG)</li>
              </ul>
            </div>
          </div>

          <div className="feature-card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <Mail size={28} style={{ color: '#8b5cf6', flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3>Step 2 — Send Us an Email</h3>
              <p style={{ margin: 0 }}>
                Email all the above details and attachments to:
              </p>
              <p style={{ margin: '0.75rem 0 0.25rem', fontSize: '1.1rem' }}>
                <a href="mailto:onboarding@globalconnect.com" style={{ color: '#14b8a6', fontWeight: 700 }}>
                  onboarding@globalconnect.com
                </a>
              </p>
              <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.9rem' }}>
                Use the subject line: <strong>"Company Registration — [Your Company Name]"</strong>
              </p>
            </div>
          </div>

          <div className="feature-card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <Clock size={28} style={{ color: '#f59e0b', flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3>Step 3 — Verification Review</h3>
              <p style={{ margin: 0 }}>
                Our admin team will review your submission and verify your documents.
                This typically takes 1–3 business days. You'll receive an email once your company
                is approved with your login credentials and next steps.
              </p>
            </div>
          </div>

          <div className="feature-card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
            <CheckCircle size={28} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3>Step 4 — You're Live</h3>
              <p style={{ margin: 0 }}>
                Once verified, log in to the Company Portal to set up your branches, create teams,
                onboard recruiters, and start posting jobs. That's it — you're ready to hire.
              </p>
            </div>
          </div>
        </div>

        <div className="cta-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '1rem', marginTop: '2rem' }}>
          <Link to="/" className="btn btn-outline">Back to Home</Link>
        </div>
      </div>

      <footer className="footer">
        &copy; {new Date().getFullYear()} Global Connect — Recruitment reimagined through trust and transparency.
      </footer>
    </div>
  );
}
