import { useState, useEffect } from "react";
import { Link, Navigate } from "react-router-dom";
import axios from "axios";
import Layout from "../components/Layout";
import AppointmentDashboard from "../components/AppointmentDashboard";
import "./Home.css";

import { API_BASE } from "../api";

function Home() {
  const [name, setName] = useState("");
  const [role, setRole] = useState("unknown");
  const isPatient = role === "patient";
  const isDoctor = role === "doctor";
  const isCareUser = isPatient || isDoctor;
  const isPrivilegedAdmin = role === "root_owner" || role === "admin";

  useEffect(() => {
    async function fetchMe() {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`${API_BASE}/user/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data?.name) setName(res.data.name);
        const status = res.data?.doctorApprovalStatus;
        const reportedRole = res.data?.effectiveRole ?? res.data?.role;
        const effectiveRole =
          reportedRole === "doctor" &&
          ((status && status !== "approved") ||
            res.data?.doctorProfileActive === false)
            ? "patient"
            : reportedRole;
        setRole(effectiveRole || "unknown");
      } catch {
        // Keep privileged and patient features hidden until the role is known.
      }
    }
    fetchMe();
  }, []);

  if (isPrivilegedAdmin) return <Navigate to="/admin" replace />;

  return (
    <Layout>
      <div className="home-page care-dashboard">
        <section className="care-welcome">
          <div className="care-welcome-bg" aria-hidden="true">
            <svg className="care-welcome-ecg" viewBox="0 0 320 60" preserveAspectRatio="none">
              <path
                className="ecg-path"
                d="M 0 34 L 58 34 L 72 22 L 84 42 L 96 10 L 108 48 L 120 28 L 136 34 L 195 34 L 208 22 L 219 42 L 231 12 L 243 46 L 254 28 L 268 34 L 320 34"
              />
            </svg>
          </div>
          <div className="care-welcome-copy">
            <span className="care-eyebrow">
              <span className="pulse-dot" aria-hidden="true" />
              YOUR CARE HUB
            </span>
            <h1>{name ? `Welcome back, ${name}` : "Your health, in one place"}</h1>
            <p>
              {isDoctor
                ? "Manage your appointment availability and stay connected to patients."
                : isPatient
                  ? "Find trusted support, get general health information, and stay connected to care."
                  : `Your ${role.replaceAll("_", " ")} account is active.`}
            </p>
            {isCareUser && (
              <div className="home-hero-cta">
                <Link to={isDoctor ? "/doctor/appointments" : "/nearby-doctors"} className="ui-btn ui-btn-primary">
                  {isDoctor ? "Set Appointment" : "Find a doctor & book"}
                  <span aria-hidden="true">→</span>
                </Link>
                <Link to="/chat" className="ui-btn ui-btn-secondary">Ask the health assistant</Link>
              </div>
            )}
          </div>
          <aside className="care-note">
            <span className="care-note-mark" aria-hidden="true">+</span>
            <p className="care-note-label">A helpful reminder</p>
            <h2>Small steps count.</h2>
            <p>Use reliable information as a starting point, and speak with a qualified professional about personal medical concerns.</p>
          </aside>
        </section>

        <AppointmentDashboard role={role} />

        <section className="care-services" aria-labelledby="care-services-title">
          <div className="care-section-heading">
            <div>
              <span className="care-eyebrow">GET STARTED</span>
              <h2 id="care-services-title">What do you need today?</h2>
            </div>
            <span className="care-section-caption">Choose a service to continue</span>
          </div>
          {!isCareUser ? (
            <div className="appointment-empty">
              <h2>Account workspace</h2>
              <p>Your current role is <strong>{role.replaceAll("_", " ")}</strong>. Patient and doctor tools are not shown for this account.</p>
              <Link to="/profile" className="care-service-link">View account profile <span aria-hidden="true">→</span></Link>
            </div>
          ) : (
            <div className="home-grid">
              <article className="ui-card home-card care-service-card stagger-card" style={{ "--stagger": 0 }}>
                <span className="home-card-icon care-icon-chat" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a7 7 0 0 1 7 7c0 2.5-1.3 4.7-3.3 5.9L15 21l-3-2-3 2-.7-6.1A7 7 0 0 1 12 2Z" />
                    <path d="M9.5 9.5h5M12 7v5" />
                  </svg>
                </span>
                <span className="care-service-label">GENERAL GUIDANCE</span>
                <h3>Health assistant</h3>
                <p>Share a concern and explore general health information.</p>
                <Link to="/chat" className="care-service-link">Start a conversation <span aria-hidden="true">→</span></Link>
              </article>

              {isDoctor ? (
                <article className="ui-card home-card care-service-card stagger-card" style={{ "--stagger": 1 }}>
                  <span className="home-card-icon care-icon-doctor" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="3" />
                      <path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4" />
                    </svg>
                  </span>
                  <span className="care-service-label">CARE CONNECTIONS</span>
                  <h3>Patient conversations</h3>
                  <p>Continue a conversation with your connected patients.</p>
                  <Link to="/doctor/appointments" className="care-service-link">Manage appointments <span aria-hidden="true">→</span></Link>
                </article>
              ) : (
                <article className="ui-card home-card care-service-card stagger-card" style={{ "--stagger": 1 }}>
                  <span className="home-card-icon care-icon-doctor" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </span>
                  <span className="care-service-label">IN YOUR AREA</span>
                  <h3>Find a doctor &amp; book</h3>
                  <p>Search approved doctors, check available appointment slots, and manage your bookings.</p>
                  <Link to="/nearby-doctors" className="care-service-link">Find a doctor <span aria-hidden="true">→</span></Link>
                </article>
              )}

              <article className="ui-card home-card care-service-card stagger-card" style={{ "--stagger": 2 }}>
                <span className="home-card-icon care-icon-medicine" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                    <path d="m8.5 8.5 7 7" />
                  </svg>
                </span>
                <span className="care-service-label">REFERENCE</span>
                <h3>Medicine information</h3>
                <p>Browse the medicine directory by health category.</p>
                <Link to="/medicine" className="care-service-link">Explore medicines <span aria-hidden="true">→</span></Link>
              </article>

              <article className="ui-card home-card care-service-card stagger-card" style={{ "--stagger": 3 }}>
                <span className="home-card-icon care-icon-medicine" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                  </svg>
                </span>
                <span className="care-service-label">REFERENCE</span>
                <h3>Health Library</h3>
                <p>Read trusted health topics, exercises, and wellness guidance.</p>
                <Link to="/look" className="care-service-link">Explore the library <span aria-hidden="true">→</span></Link>
              </article>

              {!isDoctor && (
                <article className="ui-card home-card care-service-card stagger-card" style={{ "--stagger": 4 }}>
                  <span className="home-card-icon care-icon-profile" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <line x1="19" y1="8" x2="19" y2="14" />
                      <line x1="22" y1="11" x2="16" y2="11" />
                    </svg>
                  </span>
                  <span className="care-service-label">JOIN OUR NETWORK</span>
                  <h3>Register as a doctor</h3>
                  <p>Share your professional details to join the care network.</p>
                  <Link to="/im-doctor" className="care-service-link">Start registration <span aria-hidden="true">→</span></Link>
                </article>
              )}

              {isDoctor && (
                <article className="ui-card home-card care-service-card stagger-card" style={{ "--stagger": 4 }}>
                  <span className="home-card-icon care-icon-profile" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </span>
                  <span className="care-service-label">YOUR ACCOUNT</span>
                  <h3>Professional profile</h3>
                  <p>Review your healthcare professional information.</p>
                  <Link to="/profile" className="care-service-link">View profile <span aria-hidden="true">→</span></Link>
                </article>
              )}
            </div>
          )}
        </section>

        <section className="care-safety" aria-label="Health information safety">
          <span className="care-safety-icon" aria-hidden="true">i</span>
          <p><strong>For your safety</strong> This platform provides general health information, not diagnosis or treatment. For urgent or emergency symptoms, seek immediate medical care.</p>
        </section>

        <footer className="home-footer care-footer">
          <span className="home-footer-brand">Healthcare App</span>
          <nav className="home-footer-links" aria-label="Footer navigation">
            {isCareUser && <Link to="/chat">Health chat</Link>}
            {isCareUser && <Link to="/medicine">Medicines</Link>}
            {isDoctor ? (
              <Link to="/doctor/appointments">Set Appointment</Link>
            ) : isPatient ? (
              <Link to="/nearby-doctors">Find a doctor</Link>
            ) : null}
            <Link to="/profile">Profile</Link>
          </nav>
        </footer>
      </div>
    </Layout>
  );
}

export default Home;
