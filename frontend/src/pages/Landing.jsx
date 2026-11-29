import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { applyThemePreference, getThemePreference } from "../utils/theme";
import "./auth.css";

const FEATURES = [
  {
    title: "AI Health Assistant",
    desc: "Ask general health questions anytime and upload lab reports for clear, easy-to-read summaries.",
    tone: "care-icon-chat",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2a7 7 0 0 1 7 7c0 2.5-1.3 4.7-3.3 5.9L15 21l-3-2-3 2-.7-6.1A7 7 0 0 1 12 2Z" />
        <path d="M9.5 9.5h5M12 7v5" />
      </svg>
    ),
  },
  {
    title: "Verified Nearby Doctors",
    desc: "Browse admin-verified specialists on an interactive map and connect with clinics near you.",
    tone: "care-icon-doctor",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
  {
    title: "Smart Appointments & Rx",
    desc: "Book open clinic slots in real time, reschedule seamlessly, and view digital prescriptions.",
    tone: "care-icon-profile",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="18" rx="3" />
        <path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: "Medicine & Wellness Library",
    desc: "Explore everyday medicine info, precaution notes, and guided yoga & recovery exercises.",
    tone: "care-icon-medicine",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
        <path d="m8.5 8.5 7 7" />
      </svg>
    ),
  },
];

function Landing() {
  const [theme, setTheme] = useState(getThemePreference);

  useEffect(() => {
    function syncTheme(e) {
      setTheme(e.detail || getThemePreference());
    }
    window.addEventListener("healthcare-theme-change", syncTheme);
    return () => window.removeEventListener("healthcare-theme-change", syncTheme);
  }, []);

  function toggleTheme() {
    setTheme(applyThemePreference(theme === "dark" ? "light" : "dark"));
  }

  return (
    <div className="landing-shell">
      <div className="landing-ambient" aria-hidden="true">
        <div className="landing-orb landing-orb-1" />
        <div className="landing-orb landing-orb-2" />
      </div>

      <header className="landing-nav">
        <Link to="/" className="auth-brand-link">
          <span className="auth-brand-icon" aria-hidden="true">+</span>
          <span>Healthcare App</span>
        </Link>
        <div className="landing-nav-actions">
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>
          <Link to="/login" className="ui-btn ui-btn-secondary" style={{ minHeight: "40px", padding: "8px 16px" }}>
            Login
          </Link>
          <Link to="/signup" className="ui-btn ui-btn-primary" style={{ minHeight: "40px", padding: "8px 18px" }}>
            Get Started
          </Link>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div>
            <span className="landing-pill">
              <span className="pulse-dot" aria-hidden="true" />
              Care-first digital health platform
            </span>
            <h1 className="landing-hero-title">
              Modern healthcare, designed for <span className="landing-hero-gradient">calm & clarity.</span>
            </h1>
            <p className="landing-hero-sub">
              Find admin-verified doctors nearby, book open appointment slots, explore medicine details, and get practical AI health guidance — all in one unified hub.
            </p>
            <div className="landing-hero-actions">
              <Link to="/signup" className="ui-btn ui-btn-primary">
                Create Free Account
                <span aria-hidden="true">→</span>
              </Link>
              <Link to="/login" className="ui-btn ui-btn-secondary">
                Sign in to Your Hub
              </Link>
            </div>
            <div className="landing-trust-row">
              <div className="landing-trust-item">
                <span className="landing-trust-check" aria-hidden="true">✓</span>
                <span>Verified clinic locations</span>
              </div>
              <div className="landing-trust-item">
                <span className="landing-trust-check" aria-hidden="true">✓</span>
                <span>Patient &amp; Doctor workspaces</span>
              </div>
              <div className="landing-trust-item">
                <span className="landing-trust-check" aria-hidden="true">✓</span>
                <span>Instant digital prescriptions</span>
              </div>
            </div>
          </div>

          <div className="landing-visual" aria-hidden="true">
            <div className="hero-showcase-card">
              <div className="hero-showcase-top">
                <span className="hero-showcase-tag">
                  <span className="pulse-dot" />
                  YOUR CARE HUB
                </span>
                <span style={{ fontSize: "12px", color: "#bde4d6", fontWeight: 700 }}>24/7 Ready</span>
              </div>

              <div className="hero-ecg-box">
                <div className="hero-ecg-header">
                  <span>Care Telemetry &amp; Guidance</span>
                  <span>Live Support</span>
                </div>
                <svg className="ecg-svg" viewBox="0 0 320 56" preserveAspectRatio="none">
                  <path
                    className="ecg-path"
                    d="M 0 32 L 58 32 L 72 22 L 84 40 L 96 10 L 108 48 L 120 28 L 136 32 L 195 32 L 208 22 L 219 40 L 231 12 L 243 46 L 254 28 L 268 32 L 320 32"
                  />
                </svg>
              </div>

              <div className="hero-mini-grid">
                <div className="hero-mini-tile">
                  <strong>Find Doctors</strong>
                  <span>Search by specialty, area &amp; verified map pin</span>
                </div>
                <div className="hero-mini-tile">
                  <strong>Health Assistant</strong>
                  <span>Ask questions &amp; summarize medical reports</span>
                </div>
              </div>
            </div>

            <div className="hero-float-card">
              <span className="hero-float-badge">✓</span>
              <div>
                <strong>Appointment Slots Live</strong>
                <span>Book &amp; reschedule in seconds</span>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-features" aria-labelledby="landing-features-title">
          <div className="landing-section-head">
            <span className="care-eyebrow">BUILT FOR PATIENTS &amp; DOCTORS</span>
            <h2 id="landing-features-title">Everything your care journey needs</h2>
            <p>Thoughtful tools that connect patients with trusted local care while keeping medical information approachable.</p>
          </div>

          <div className="bento-grid">
            {FEATURES.map((feat, idx) => (
              <article
                key={feat.title}
                className="bento-card stagger-card"
                style={{ "--stagger": idx }}
              >
                <span className={`bento-icon ${feat.tone}`}>{feat.icon}</span>
                <h3>{feat.title}</h3>
                <p>{feat.desc}</p>
              </article>
            ))}
          </div>

          <div className="landing-cta-banner">
            <div>
              <h2>Ready to step into your Care Hub?</h2>
              <p>Create a patient account in under a minute, or apply to join as a verified doctor after signing in.</p>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Link to="/signup" className="ui-btn ui-btn-primary">Get Started Now</Link>
              <Link to="/login" className="ui-btn ui-btn-secondary">I already have an account</Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Landing;
