import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminHeader.css";

export default function AdminHeader() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem("user")) || null;

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setMenuOpen(false);
    navigate("/login");
  };

  const handleNavigation = (path) => {
    navigate(path);
    setMenuOpen(false);
  };

  return (
    <header className="admin-header">
      {/* Brand Logo Section */}
      <div className="admin-header__logo">
        <div className="logo-icon">◆</div>
        <div className="logo-text">
          <h1>Persist</h1>
          <p>REAL ESTATE</p>
        </div>
      </div>

      {/* Navigation Links - Hidden on mobile */}
      <nav className="admin-header__nav">
        <button 
          className="nav-link" 
          onClick={() => handleNavigation("/admin/dashboard")}
        >
          Dashboard
        </button>
        <button 
          className="nav-link" 
          onClick={() => handleNavigation("/admin/properties")}
        >
          Properties
        </button>
        <button 
          className="nav-link" 
          onClick={() => handleNavigation("/admin/clients")}
        >
          Clients
        </button>
        <button 
          className="nav-link" 
          onClick={() => handleNavigation("/admin/inquiries")}
        >
          Inquiries
        </button>
      </nav>

      {/* Right Section: User Profile & Actions */}
      <div className="admin-header__right">
        {user ? (
          <div className="user-section">
            {/* User Display */}
            <div className="user-info">
              <span className="user-name">{user.name || user.email}</span>
              <span className="user-role">{user.role || "Admin"}</span>
            </div>

            {/* Profile Dropdown Button */}
            <button
              className="profile-trigger"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
            >
              <div className="profile-avatar">
                {user.name
                  ? user.name.split(" ").map((n) => n[0]).join("")
                  : "U"}
              </div>
              <svg
                className={`dropdown-arrow ${menuOpen ? "open" : ""}`}
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M4 6L8 10L12 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* Dropdown Menu */}
            {menuOpen && (
              <div className="dropdown-menu">
                <button
                  className="dropdown-item"
                  onClick={() => handleNavigation("/admin/profile")}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />
                  </svg>
                  View Profile
                </button>
                <button
                  className="dropdown-item"
                  onClick={() => handleNavigation("/admin/settings")}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m6.08 0l4.24-4.24M1 12h6m6 0h6m-1.78 7.78l-4.24-4.24m-6.08 0l-4.24 4.24" />
                  </svg>
                  Settings
                </button>
                <div className="dropdown-divider"></div>
                <button className="dropdown-item danger" onClick={handleLogout}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                  </svg>
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="auth-section">
            <button
              className="auth-button login-btn"
              onClick={() => handleNavigation("/login")}
            >
              Login
            </button>
            <button
              className="auth-button signup-btn"
              onClick={() => handleNavigation("/signup")}
            >
              Sign Up
            </button>
          </div>
        )}
      </div>

      {/* Mobile Menu Toggle */}
      <button className="mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
        <span></span>
        <span></span>
        <span></span>
      </button>
    </header>
  );
}