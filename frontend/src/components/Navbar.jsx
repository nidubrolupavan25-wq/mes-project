import React, { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { logoutUser } from "../services/authService";
import "./Navbar.css";

function Navbar({ user }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (_) {
      // Ignore network errors on logout and clear local session state
    } finally {
      sessionStorage.clear();
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="mes-shell">
      <header className="mes-topbar">
        <div className="mes-brand">
          <img src="/jhaishnalogo_1.png" alt="MES Logo" />
          <h1>Manufacturing Execution System</h1>
        </div>
        <div className="mes-user-actions">
          <span>Welcome, {user?.username || "User"}</span>
          <button type="button" className="mes-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <button
        type="button"
        className="mes-mobile-toggle"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        ☰ Menu
      </button>

      <nav className={`mes-nav ${menuOpen ? "open" : ""}`}>
        <NavLink to="/dashboard" className="mes-nav-item">
          <span className="mes-nav-icon">🏠</span>
          <span>Home</span>
        </NavLink>

        <NavLink to="/product-catalogue" className="mes-nav-item">
          <span className="mes-nav-icon">📦</span>
          <span>Product Catalog</span>
        </NavLink>

        <Link to="/dashboard" className="mes-nav-item">
          <span className="mes-nav-icon">📜</span>
          <span>Recipe Management</span>
        </Link>

        <NavLink to="/workorder" className="mes-nav-item">
          <span className="mes-nav-icon">📄</span>
          <span>Work Order</span>
        </NavLink>


        <Link to="/dashboard" className="mes-nav-item">
          <span className="mes-nav-icon">📅</span>
          <span>Scheduling</span>
        </Link>

        <Link to="/dashboard" className="mes-nav-item">
          <span className="mes-nav-icon">🛠️</span>
          <span>Execution</span>
        </Link>

        <Link to="/dashboard" className="mes-nav-item">
          <span className="mes-nav-icon">📍</span>
          <span>Tracking</span>
        </Link>

        <div className="mes-nav-item mes-has-subnav">
          <span className="mes-nav-icon">📥</span>
          <span>Inventory Mngt</span>
          <div className="mes-subnav">
            <Link to="/dashboard">Inventory Dashboard</Link>
            <Link to="/dashboard">Add Stock</Link>
            <Link to="/dashboard">Warehouse Management</Link>
            <Link to="/dashboard">Raw Materials</Link>
            <Link to="/dashboard">Finished Products</Link>
            <Link to="/dashboard">Delivery</Link>
          </div>
        </div>

        <Link to="/dashboard" className="mes-nav-item">
          <span className="mes-nav-icon">🖥️</span>
          <span>Machine Mngt</span>
        </Link>

        <Link to="/dashboard" className="mes-nav-item">
          <span className="mes-nav-icon">🕒</span>
          <span>Shift Management</span>
        </Link>

        {user?.access_level === "manager" && (
          <Link to="/dashboard" className="mes-nav-item">
            <span className="mes-nav-icon">👥</span>
            <span>User Mngt</span>
          </Link>
        )}
      </nav>
    </div>
  );
}

export default Navbar;