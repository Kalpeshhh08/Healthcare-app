import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { shouldShowDoctorVerification } from "../utils/doctorVerificationRouting";
import "./auth.css";
import { API_BASE } from "../api";

function EyeIcon({ open }) {
  return open ? (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function Login() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  function handleChange(e) {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await axios.post(`${API_BASE}/user/login`, formData);
      localStorage.setItem("token", res.data.token);
      const user = res.data?.user;
      const role = user?.role;

      if (role === "admin" || role === "root_owner") {
        navigate("/admin");
        return;
      }
      if (shouldShowDoctorVerification(user)) {
        navigate("/doctor/verification");
        return;
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.error ?? "Invalid Username Or Password");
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

        <h1>Welcome back</h1>
        <p className="subtitle">Sign in to access your Care Hub</p>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Email</label>
          <input type="text" required name="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} />

          <label>Password</label>
          <div className="password-field">
            <input type={showPassword ? "text" : "password"} required name="password" placeholder="••••••••" value={formData.password} onChange={handleChange} />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>

          <button type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <span className="btn-spinner" aria-hidden="true" />
                Signing in...
              </>
            ) : (
              "Login"
            )}
          </button>
        </form>

        <p className="footer-link" style={{ marginTop: "12px" }}>
          <Link to="/forgot-password">Forgot Password?</Link>
        </p>

        <p className="footer-link">
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
