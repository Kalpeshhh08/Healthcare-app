import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  getDoctorVerificationState,
  shouldShowDoctorVerification,
} from "../utils/doctorVerificationRouting";
import "./auth.css";
import { API_BASE } from "../api";

function DoctorVerification() {
  const navigate = useNavigate();
  const [name, setName] = useState("Doctor");
  const [verificationState, setVerificationState] = useState("pending");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStatus() {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const res = await axios.get(`${API_BASE}/user/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!shouldShowDoctorVerification(res.data)) {
          navigate("/dashboard", { replace: true });
          return;
        }

        setName(res.data?.name || "Doctor");
        setVerificationState(getDoctorVerificationState(res.data) || "pending");
        setReason(res.data?.rejectionReason || "");
      } catch {
        navigate("/login", { replace: true });
      } finally {
        setLoading(false);
      }
    }

    fetchStatus();
  }, [navigate]);

  if (loading) {
    return (
      <div className="auth-wrapper" style={{ minHeight: "100vh", padding: "40px 20px" }}>
        <div className="auth-card verify-card">
          <div className="skeleton-lines">
            <div className="skeleton-block skeleton-line-lg" />
            <div className="skeleton-block skeleton-line-md" />
            <div className="skeleton-block skeleton-line-sm" />
          </div>
        </div>
      </div>
    );
  }

  const isRejected = verificationState === "rejected";
  const isRemoved = verificationState === "removed";
  const isPending = verificationState === "pending";

  return (
    <div className="auth-wrapper" style={{ minHeight: "100vh", padding: "40px 20px" }}>
      <div className="auth-card verify-card">
        <div className="auth-brand-row">
          <Link to="/dashboard" className="auth-brand-link">
            <span className="auth-brand-icon" aria-hidden="true">+</span>
            <span>Healthcare App</span>
          </Link>
          <span className={`ui-badge ${isPending ? "ui-badge-warning" : "ui-badge-error"}`}>
            {isPending && <span className="pulse-dot pulse-dot-amber" aria-hidden="true" />}
            {isRemoved ? "Inactive" : isRejected ? "Needs Attention" : "Pending Review"}
          </span>
        </div>

        <div className="verify-status-header">
          <div
            className={`verify-status-orb ${
              isPending ? "verify-status-orb-pending" : "verify-status-orb-error"
            }`}
            aria-hidden="true"
          >
            {isPending ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            )}
          </div>
          <div>
            <h1 style={{ marginBottom: "2px" }}>
              {isRemoved
                ? "Doctor access removed"
                : isRejected
                  ? "Verification update"
                  : "Verification pending"}
            </h1>
            <p className="subtitle" style={{ marginBottom: 0 }}>
              {isRemoved
                ? `Hi ${name}, your doctor profile is inactive.`
                : isRejected
                  ? `Hi ${name}, your doctor registration needs attention.`
                  : `Hi ${name}, your account is being reviewed.`}
            </p>
          </div>
        </div>

        {isRemoved ? (
          <div className="error-box" style={{ marginBottom: "16px" }}>
            Doctor privileges have been removed. Your account and patient access remain active.
          </div>
        ) : isRejected ? (
          <div className="error-box" style={{ marginBottom: "16px" }}>
            Your doctor profile was rejected.
            {reason ? <div style={{ marginTop: "8px" }}>Reason: {reason}</div> : null}
          </div>
        ) : (
          <div className="success-box" style={{ marginBottom: "16px" }}>
            Your doctor registration is awaiting approval from the admin team.
          </div>
        )}

        {isPending && (
          <div className="verify-steps" aria-label="Doctor verification progress">
            <div className="verify-step verify-step-done">
              <span className="verify-step-dot" aria-hidden="true">✓</span>
              <span>Application details submitted</span>
            </div>
            <div className="verify-step verify-step-active">
              <span className="verify-step-dot" aria-hidden="true">2</span>
              <span>Admin team reviewing credentials</span>
            </div>
            <div className="verify-step verify-step-pending">
              <span className="verify-step-dot" aria-hidden="true">3</span>
              <span>Doctor dashboard &amp; listing unlocked</span>
            </div>
          </div>
        )}

        <p style={{ lineHeight: 1.6, color: "var(--color-text-secondary)", fontSize: "var(--text-sm)" }}>
          {isRemoved
            ? "You can continue using patient features. Submit a new doctor application to request review; doctor access will return only after approval."
            : isRejected
              ? "You can continue using patient features. Doctor dashboard access remains unavailable until a new application is approved."
              : "You can continue using patient features while your application is reviewed. Doctor dashboard access is available only after approval."}
        </p>

        <div className="verify-actions">
          {(isRejected || isRemoved) && (
            <button type="button" className="verify-btn-primary" onClick={() => navigate("/im-doctor")}>
              Apply Again
            </button>
          )}
          <button type="button" className="verify-btn-primary" onClick={() => navigate("/dashboard")}>
            Continue as patient
          </button>
          <button
            type="button"
            className="verify-btn-secondary"
            onClick={() => {
              localStorage.removeItem("token");
              navigate("/login", { replace: true });
            }}
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

export default DoctorVerification;
