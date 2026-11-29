import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import "./Layout.css";

import { API_BASE } from "../api";

function Layout({ children }) {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [role, setRole] = useState("unknown");
  const [userName, setUserName] = useState("");

  // Same role-detection pattern used across the app (/user/me).
  useEffect(() => {
    async function fetchMe() {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`${API_BASE}/user/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const reportedRole = res.data?.effectiveRole ?? res.data?.role;
        const status = res.data?.doctorApprovalStatus;
        if (["admin", "root_owner", "super_admin"].includes(reportedRole)) {
          setRole(reportedRole);
        } else if (["patient", "doctor"].includes(reportedRole)) {
          setRole(
            reportedRole === "doctor" &&
              status === "approved" &&
              res.data?.doctorProfileActive !== false
              ? "doctor"
              : "patient"
          );
        }
        if (res.data?.name) setUserName(res.data.name);
      } catch {
        // Keep only role-neutral navigation until the current role is known.
      }
    }
    fetchMe();
  }, []);

  function toggleSidebar() {
    setSidebarOpen(!sidebarOpen);
  }

  return (
    <div>
      <Navbar
        onMenuClick={toggleSidebar}
        sidebarOpen={sidebarOpen}
        role={role}
        userName={userName}
      />
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        role={role}
      />
      <main className="layout-content">
        <div key={location.pathname} className="page-enter">
          {children}
        </div>
      </main>
    </div>
  );
}

export default Layout;
