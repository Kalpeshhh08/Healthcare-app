import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "./auth.css";
import { API_BASE } from "../api";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const res = await axios.post(`${API_BASE}/user/forgot-password`, { email });
      setMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ maxWidth: "410px" }}>
        <div className="auth-brand-row">
          <Link to="/" className="auth-brand-link">
            <span className="auth-brand-icon" aria-hidden="true">+</span>
            <span>Healthcare App</span>
          </Link>
        </div>

        <h1>Forgot Password</h1>
        <p className="subtitle">Enter your account email and we&apos;ll send a secure reset link valid for 15 minutes.</p>

        {error && <div className="error-box">{error}</div>}
        {message && <div className="success-box">{message}</div>}

        <form onSubmit={handleSubmit}>
          <label>Email</label>
          <input type="text" required name="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />

          <button type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <span className="btn-spinner" aria-hidden="true" />
                Sending link...
              </>
            ) : (
              "Send Reset Link"
            )}
          </button>
        </form>

        <p className="footer-link">
          Remembered your password? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
