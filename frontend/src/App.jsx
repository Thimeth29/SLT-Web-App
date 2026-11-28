import { createContext, useContext, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { Forgot, Login, Register, Reset, Verify } from "./pages/AuthPages.jsx";
import Customers from "./pages/Customers.jsx";
import CustomerApprovals from "./pages/CustomerApprovals.jsx";
import CustomerForm from "./pages/CustomerForm.jsx";
import AdminLogs from "./pages/AdminLogs.jsx";
import AdminUsers from "./pages/AdminUsers.jsx";

// Global Toast System for User-Friendly Instant Feedback
const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

function Protected({ children, adminOrDgm, adminOnly }) {
  const { user, isAdmin, canManageUsers } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  if (adminOrDgm && !canManageUsers) return <Navigate to="/" replace />;
  return children;
}

// Crisp inline SVGs
function IconCustomers() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 18, height: 18 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 011.875 1.875v1.5a1.875 1.875 0 01-1.875 1.875H5.625A1.875 1.875 0 013.75 7.875v-1.5A1.875 1.875 0 015.625 4.5z" />
    </svg>
  );
}

function IconAddCustomer() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 18, height: 18 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v6m3-3h-6m-1.5-4.5a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.6-7.812-1.7a.75.75 0 01-.437-.695z" />
    </svg>
  );
}

function IconUsers() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 18, height: 18 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  );
}

function IconApprovals() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 18, height: 18 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75l2.25 2.25L15 10.5m6.75 1.5a9.75 9.75 0 11-19.5 0 9.75 9.75 0 0119.5 0z" />
    </svg>
  );
}

function IconLogs() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 18, height: 18 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 8.25h16.5M3.75 4.5h16.5" />
    </svg>
  );
}

function IconLogout() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
    </svg>
  );
}

export default function App() {
  const { user, logout, isAdmin, canManageUsers } = useAuth();
  const location = useLocation();
  const [toastMsg, setToastMsg] = useState("");

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2800);
  };

  // If user is not authenticated, render auth routes in dedicated layout
  if (!user) {
    return (
      <ToastContext.Provider value={{ showToast }}>
        <div className={`auth-wrapper ${location.pathname === "/login" ? "login-page" : ""}`}>
          <div className="auth-brand-header">
            <img src="/logo.png" alt="SLTMobitel Data Center" className="auth-logo-img" />
            <div className="auth-brand-sub">Internet Data Center Customer Portal</div>
          </div>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route path="/reset" element={<Reset />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
          {toastMsg && (
            <div className="floating-toast">
              <span>{toastMsg}</span>
            </div>
          )}
        </div>
      </ToastContext.Provider>
    );
  }

  // Helper for initials
  const initials = user.fullName
    ? user.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : "SLT";

  return (
    <ToastContext.Provider value={{ showToast }}>
      <div className="app-shell">
        {/* Top Signature SLTMobitel Brand Ribbon */}
        <div className="top-brand-ribbon"></div>

        {/* 1-Line Top Navigation Bar */}
        <header className="top-nav-bar">
          <div className="top-nav-container">
            {/* Left: Brand Logo & Desktop Navigation Links */}
            <div className="top-nav-left">
              <Link to="/" className="top-nav-logo">
                <img src="/logo.png" alt="SLTMobitel Data Center" />
                <div className="logo-badge-group desktop-only">
                  <span className="logo-badge-title">IDC PORTAL</span>
                  <span className="logo-badge-tag">Tier III Cloud & Data Centers</span>
                </div>
              </Link>

              <div className="nav-divider desktop-only"></div>

              {/* Desktop Navigation Links */}
              <nav className="top-nav-links desktop-only">
                <Link
                  to="/"
                  className={`top-nav-link ${location.pathname === "/" ? "active" : ""}`}
                >
                  <IconCustomers />
                  <span>Customer Records</span>
                </Link>
                <Link
                  to="/customers/new"
                  className={`top-nav-link ${location.pathname === "/customers/new" ? "active" : ""}`}
                >
                  <IconAddCustomer />
                  <span>Add Customer</span>
                </Link>

                {canManageUsers && (
                  <Link
                    to="/approvals"
                    className={`top-nav-link ${location.pathname === "/approvals" ? "active" : ""}`}
                  >
                    <IconApprovals />
                    <span>Approvals</span>
                  </Link>
                )}

                {canManageUsers && (
                  <Link
                    to="/admin/users"
                    className={`top-nav-link ${location.pathname === "/admin/users" ? "active" : ""}`}
                  >
                    <IconUsers />
                    <span>User Management</span>
                  </Link>
                )}

                {isAdmin && (
                  <Link
                    to="/admin/logs"
                    className={`top-nav-link ${location.pathname === "/admin/logs" ? "active" : ""}`}
                  >
                    <IconLogs />
                    <span>Activity Logs</span>
                  </Link>
                )}
              </nav>
            </div>

            {/* Right: User Profile & Sign Out */}
            <div className="top-nav-right">
              <div className="user-chip" title={`${user.fullName} (${user.role})`}>
                <div className="user-avatar">{initials}</div>
                <span className="user-name desktop-only">{user.fullName}</span>
                <span className={`user-role-badge ${user.role === "ADMIN" ? "admin" : user.role === "DGM" ? "dgm" : ""}`}>
                  {user.role === "ACCOUNT_MANAGER" ? "Account Manager" : user.role}
                </span>
              </div>

              <button type="button" className="signout-btn" onClick={logout} title="Sign Out">
                <IconLogout />
                <span className="desktop-only">Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area with Smooth Page Transition */}
        <main className="page-content" key={location.pathname}>
          <Routes>
            <Route path="/" element={<Protected><Customers /></Protected>} />
            <Route path="/customers/new" element={<Protected><CustomerForm /></Protected>} />
            <Route path="/customers/:id" element={<Protected><CustomerForm /></Protected>} />
            <Route path="/approvals" element={<Protected adminOrDgm><CustomerApprovals /></Protected>} />
            <Route path="/admin/users" element={<Protected adminOrDgm><AdminUsers /></Protected>} />
            <Route path="/admin/logs" element={<Protected adminOnly><AdminLogs /></Protected>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Floating Toast Notification */}
        {toastMsg && (
          <div className="floating-toast">
            <svg fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="#38a825" style={{ width: 18, height: 18 }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Fixed Native-Style Bottom Navigation Bar for Mobile */}
        <nav className="mobile-bottom-nav mobile-only">
          <Link
            to="/"
            className={`mobile-nav-item ${location.pathname === "/" ? "active" : ""}`}
          >
            <IconCustomers />
            <span>Customers</span>
          </Link>
          <Link
            to="/customers/new"
            className={`mobile-nav-item ${location.pathname === "/customers/new" ? "active" : ""}`}
          >
            <IconAddCustomer />
            <span>Add</span>
          </Link>
          {canManageUsers && (
            <Link
              to="/approvals"
              className={`mobile-nav-item ${location.pathname === "/approvals" ? "active" : ""}`}
            >
              <IconApprovals />
              <span>Approvals</span>
            </Link>
          )}
          {canManageUsers && (
            <Link
              to="/admin/users"
              className={`mobile-nav-item ${location.pathname === "/admin/users" ? "active" : ""}`}
            >
              <IconUsers />
              <span>Users</span>
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin/logs"
              className={`mobile-nav-item ${location.pathname === "/admin/logs" ? "active" : ""}`}
            >
              <IconLogs />
              <span>Logs</span>
            </Link>
          )}
        </nav>
      </div>
    </ToastContext.Provider>
  );
}
