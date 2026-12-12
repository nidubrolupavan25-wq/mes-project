import React, { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { logoutUser } from "../services/authService";
import "../styles/auth/Navbar.css";

function getStoredUser(propUser) {
  if (propUser && typeof propUser === "object") return propUser;
  const raw = sessionStorage.getItem("loggedInUser");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null
      ? parsed
      : { username: String(parsed) };
  } catch {
    return { username: raw };
  }
}

function Navbar({ user }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const currentUser = getStoredUser(user);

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
          <img src="/images/jhaishna_logo2.png" alt="Jhaishna Logo" />
          <span className="mes-brand-name">Jhaishna</span>
        </div>

        <h1 className="mes-system-title">Manufacturing Execution System</h1>

        <div className="mes-user-actions">
          <span className="mes-welcome-text">
            Welcome, {currentUser?.username || "jhaishna"}
          </span>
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
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">🏠</span>
          <span className="mes-nav-label">Home</span>
        </NavLink>

        <NavLink
          to="/product-catalogue"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">📦</span>
          <span className="mes-nav-label">Product Catalog</span>
        </NavLink>

        <NavLink
          to="/recipe-management"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">📜</span>
          <span className="mes-nav-label">Recipe Management</span>
        </NavLink>

        <NavLink
          to="/workorder"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">📄</span>
          <span className="mes-nav-label">Work Order</span>
        </NavLink>

        <NavLink
          to="/scheduling"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">📅</span>
          <span className="mes-nav-label">Scheduling</span>
        </NavLink>

        <NavLink
          to="/execution"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">🛠️</span>
          <span className="mes-nav-label">Execution</span>
        </NavLink>

        <NavLink
          to="/tracking"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">📍</span>
          <span className="mes-nav-label">Tracking</span>
        </NavLink>

        <div className="mes-nav-item mes-has-subnav">
          <span className="mes-nav-icon">📥</span>
          <span className="mes-nav-label">Inventory Mngt</span>
          <div className="mes-subnav">
            <Link to="/inventory/dashboard">Inventory Dashboard</Link>
            <Link to="/inventory/add-stock">Add Stock</Link>
            <Link to="/inventory/warehouse">Warehouse Management</Link>
            <Link to="/inventory/raw-materials">Raw Materials</Link>
            <Link to="/inventory/finished-products">Finished Products</Link>
            <Link to="/inventory/delivery">Delivery</Link>
          </div>
        </div>

        <NavLink
          to="/machines"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">🖥️</span>
          <span className="mes-nav-label">Machine Mngt</span>
        </NavLink>

        <NavLink
          to="/shifts"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">🕒</span>
          <span className="mes-nav-label">Shift Management</span>
        </NavLink>

        <NavLink
          to="/users"
          className={({ isActive }) =>
            `mes-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="mes-nav-icon">👥</span>
          <span className="mes-nav-label">User Mngt</span>
        </NavLink>
      </nav>
    </div>
  );
}

export default Navbar;