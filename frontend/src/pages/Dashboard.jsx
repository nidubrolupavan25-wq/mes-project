import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { getDashboardSummary } from "../services/dashboardService";
import "../styles/auth/Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const cachedUser = JSON.parse(sessionStorage.getItem("loggedInUser") || "{}");

  const [data, setData] = useState({
    user: cachedUser,
    counts: {
      total_work_orders: 0,
      in_progress: 0,
      completed: 0,
    },
    overall_oee: "N/A",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getDashboardSummary()
      .then((res) => {
        if (!active) return;
        if (res.data?.success) {
          const nextUser = res.data.user || cachedUser;
          if (res.data.user) {
            sessionStorage.setItem("loggedInUser", JSON.stringify(res.data.user));
          }
          setData({
            user: nextUser,
            counts: res.data.counts || {
              total_work_orders: 0,
              in_progress: 0,
              completed: 0,
            },
            overall_oee: res.data.overall_oee ?? "N/A",
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) {
          setError("Session expired or unauthorized on dashboard API.");
          return;
        }
        setError(err.response?.data?.message || "Failed to load dashboard summary");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const { user, counts, overall_oee } = data;

  return (
    <div className="dashboard-page">
      <Navbar user={user} />

      {error && <div className="dashboard-error">{error}</div>}

      <main className="dashboard-grid">
        <section className="dashboard-card">
          <h2>User Information</h2>
          {loading && !user?.username ? (
            <p className="dashboard-muted">Loading user details...</p>
          ) : (
            <div className="user-info-list">
              <p>
                <span className="label-blue">Username:</span>{" "}
                <span>{user?.username || "-"}</span>
              </p>
              <p>
                <span className="label-blue">Access Level:</span>{" "}
                <span>{user?.access_level || user?.role || "-"}</span>
              </p>
              <p>
                <span className="label-blue">Email ID:</span>{" "}
                <span>{user?.email || "-"}</span>
              </p>
              <p>
                <span className="label-blue">Phone:</span>{" "}
                <span>{user?.phone || "-"}</span>
              </p>
            </div>
          )}
        </section>

        <section className="dashboard-card spc-oee-card">
          <div
            className="spc-block"
            onClick={() => window.open("http://127.0.0.1:8050/", "_blank", "noopener,noreferrer")}
          >
            <h2>SPC</h2>
            <p className="spc-caption">
              Statistical Process Control is for Monitoring and controlling processes using statistics.
            </p>
          </div>

          <div className="oee-block">
            <h2>OEE</h2>
            <div className="metric-value">{overall_oee}%</div>
          </div>

          <div className="machine-row">
            <button
              type="button"
              className="machine-btn"
              onClick={() => navigate("/dashboard")}
            >
              Machine-1
            </button>
            <button
              type="button"
              className="machine-btn"
              onClick={() => navigate("/dashboard")}
            >
              Machine-2
            </button>
            <button
              type="button"
              className="machine-btn"
              onClick={() => navigate("/dashboard")}
            >
              Machine-3
            </button>
          </div>
        </section>

        <section className="dashboard-card">
          <h2>Total Work Orders</h2>
          <div className="metric-value">{counts.total_work_orders}</div>

          <h2>In Progress</h2>
          <div className="metric-value">{counts.in_progress}</div>

          <h2>Completed</h2>
          <div className="metric-value">{counts.completed}</div>
        </section>
      </main>

      <footer className="dashboard-footer">
        &copy; 2026 MES Project. All Rights Reserved.
      </footer>
    </div>
  );
}

export default Dashboard;