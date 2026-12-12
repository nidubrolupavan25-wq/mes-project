import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import "../../styles/auth/manage_users.css";

const API_CANDIDATES = [
  "http://127.0.0.1:8000/api/users",
  "http://localhost:8000/api/users",
];

async function fetchUsersFromApi() {
  let lastError = null;
  for (const baseUrl of API_CANDIDATES) {
    try {
      const response = await fetch(`${baseUrl}?refresh=1`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      return Array.isArray(data) ? data : data.users || [];
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Failed to fetch");
}

export default function ManageUsersPage({
  externalError = "",
  externalStatus = "",
  onClearExternalAlerts,
  selectedUser,
  onSelectUser,
  onOpenCreatePage,
  onOpenEditPage,
}) {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  async function loadUsers() {
    setLoading(true);
    setError("");
    try {
      const list = await fetchUsersFromApi();
      setUsers(list);
    } catch (err) {
      setError(err?.message || "Failed to fetch");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  function handleCreateClick() {
    if (onOpenCreatePage) {
      onOpenCreatePage();
      return;
    }
    navigate("/users/create");
  }

  function handleEditClick(userObj) {
    try {
      sessionStorage.setItem("selected_edit_user", JSON.stringify(userObj));
    } catch (_) {
      // ignore storage errors
    }
    if (onSelectUser) onSelectUser(userObj);
    if (onOpenEditPage) {
      onOpenEditPage(userObj);
      return;
    }
    navigate(`/users/update/${encodeURIComponent(userObj.username)}`, {
      state: { user: userObj },
    });
  }

  async function handleDeleteUser(userObj) {
    const confirmed = window.confirm(
      `Are you sure you want to delete user "${userObj.username}"?`
    );
    if (!confirmed) return;

    setError("");
    setStatusMessage("");
    if (onClearExternalAlerts) onClearExternalAlerts();

    let deleted = false;
    let lastDeleteErr = "Failed to delete user";

    for (const baseUrl of API_CANDIDATES) {
      try {
        const res = await fetch(
          `${baseUrl}/${encodeURIComponent(userObj.username)}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          deleted = true;
          break;
        }
        const errBody = await res.json().catch(() => null);
        lastDeleteErr =
          errBody?.error || errBody?.message || `HTTP ${res.status}`;
        if (res.status >= 400 && res.status < 500) {
          break;
        }
      } catch (err) {
        lastDeleteErr = err?.message || "Failed to delete user";
      }
    }

    if (!deleted) {
      setError(lastDeleteErr);
      return;
    }

    if (selectedUser && selectedUser.username === userObj.username && onSelectUser) {
      onSelectUser(null);
    }
    setStatusMessage(`User "${userObj.username}" deleted successfully`);
    await loadUsers();
  }

  const combinedError = externalError || error;
  const combinedStatus = externalStatus || statusMessage;

  return (
    <>
      <Navbar />
      <div
        className="page-container"
        style={{ paddingTop: "175px", paddingBottom: "32px" }}
      >
        <div style={{ height: "28px" }} />
        <h1
          className="page-title"
          style={{ marginTop: "16px", marginBottom: "18px" }}
        >
          Manage Users
        </h1>

        {combinedError && <div className="alert-error">{combinedError}</div>}
        {combinedStatus && <div className="alert-success">{combinedStatus}</div>}

        {selectedUser && (
          <div className="selected-user-card">
            <h3>Selected Employee Details</h3>
            <p>
              <strong>Username:</strong> {selectedUser.username}
            </p>
            <p>
              <strong>Email:</strong> {selectedUser.email || "-"}
            </p>
            <p>
              <strong>Phone:</strong> {selectedUser.phone || "-"}
            </p>
            <p>
              <strong>Access Level:</strong> {selectedUser.access_level}
            </p>
            <div className="card-actions">
              <button
                type="button"
                className="btn-blue"
                onClick={() => handleEditClick(selectedUser)}
              >
                Edit User
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onSelectUser && onSelectUser(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        )}

        <div className="table-scroll-box">
          <table className="users-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Access Level</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
                    No users found
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u.id ?? u.username}
                    onClick={() => onSelectUser && onSelectUser(u)}
                    style={{ cursor: "pointer" }}
                  >
                    <td>{u.username}</td>
                    <td>{u.email || ""}</td>
                    <td>{u.phone || ""}</td>
                    <td>{u.access_level}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="action-group">
                        <button
                          type="button"
                          className="icon-circle-btn icon-edit"
                          title="Edit User"
                          onClick={() => handleEditClick(u)}
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.21a1.003 1.003 0 0 0 0-1.42l-2.34-2.34a1.003 1.003 0 0 0-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="icon-circle-btn icon-delete"
                          title="Delete User"
                          onClick={() => handleDeleteUser(u)}
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bottom-actions">
          <button type="button" className="btn-blue" onClick={handleCreateClick}>
            Create User
          </button>
        </div>
      </div>
    </>
  );
}