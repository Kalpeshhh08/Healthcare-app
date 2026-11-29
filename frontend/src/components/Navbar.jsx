import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { applyThemePreference, getThemePreference } from "../utils/theme";
import "./Navbar.css";

const PATIENT_LINKS = [
  { to: "/dashboard", label: "Home" },
  { to: "/nearby-doctors", label: "Find Doctor" },
  { to: "/chat", label: "AI Chat" },
  { to: "/patient/prescriptions", label: "My Prescriptions" },
  { to: "/patient/appointments", label: "History" },
  { to: "/medicine", label: "Medicines" },
  { to: "/look", label: "Health Library" },
];

const DOCTOR_LINKS = [
  { to: "/dashboard", label: "Home" },
  { to: "/doctor/appointments", label: "Set Appointment" },
  { to: "/chat", label: "Patients" },
  { to: "/doctor/prescriptions", label: "Prescriptions" },
  { to: "/medicine", label: "Medicines" },
];

const ADMIN_LINKS = [
  { to: "/dashboard", label: "Home" },
  { to: "/admin", label: "Admin Dashboard" },
  { to: "/profile", label: "Profile" },
];

const ACCOUNT_LINKS = [
  { to: "/dashboard", label: "Home" },
  { to: "/profile", label: "Profile" },
];

const ROOT_OWNER_LINKS = [
  { to: "/dashboard", label: "Home" },
  { to: "/admin", label: "Root Owner Dashboard" },
  { to: "/profile", label: "Profile" },
];

function Navbar({ onMenuClick, sidebarOpen, role, userName }) {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(getThemePreference);

  useEffect(() => {
    function handleThemeSync(event) {
      if (event.detail) {
        setTheme(event.detail);
      } else {
        setTheme(getThemePreference());
      }
    }
    window.addEventListener("healthcare-theme-change", handleThemeSync);
    window.addEventListener("storage", handleThemeSync);
    return () => {
      window.removeEventListener("healthcare-theme-change", handleThemeSync);
      window.removeEventListener("storage", handleThemeSync);
    };
  }, []);

  const links =
    role === "doctor"
      ? DOCTOR_LINKS
      : role === "patient"
        ? PATIENT_LINKS
        : role === "root_owner"
          ? ROOT_OWNER_LINKS
          : role === "admin"
            ? ADMIN_LINKS
            : ACCOUNT_LINKS;
  const initial = (userName || "").trim().charAt(0).toUpperCase();

  function goToProfile() {
    navigate("/profile");
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(applyThemePreference(next));
  }

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="menu-btn"
          onClick={onMenuClick}
          aria-label="Toggle navigation"
          aria-expanded={sidebarOpen}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <line x1="4" y1="7" x2="20" y2="7" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="17" x2="20" y2="17" />
          </svg>
        </button>
        <Link to="/dashboard" className="navbar-brand">
          <span className="navbar-brand-mark" aria-hidden="true">+</span>
          <span>Healthcare App</span>
        </Link>
      </div>
      {!sidebarOpen && (
        <div className="navbar-links">
          {links.map((l) => (
            <NavLink
              key={l.to + l.label}
              to={l.to}
              className={({ isActive }) => `navbar-link${isActive ? " navbar-link-active" : ""}`}
            >
              {l.label}
            </NavLink>
          ))}
        </div>
      )}
      <div className="navbar-right">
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
        <button
          type="button"
          className="avatar-btn"
          onClick={goToProfile}
          aria-label="Open profile"
          title={userName || "Profile"}
        >
          {initial || "U"}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
