import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar";
import "../../styles/auth/manage_users.css";

const API_CANDIDATES = [
  "http://127.0.0.1:8000/api/users",
  "http://localhost:8000/api/users",
];

const VALID_ACCESS_LEVELS = ["manager", "supervisor", "operator"];

function normalizeAccessLevelValue(val) {
  const lower = String(val || "manager")
    .trim()
    .toLowerCase();
  return VALID_ACCESS_LEVELS.includes(lower) ? lower : "operator";
}

function extractErrorMessage(data, rawText, status) {
  if (data && typeof data === "object") {
    if (data.error) return String(data.error);
    if (data.message) return String(data.message);
    if (data.detail) {
      return typeof data.detail === "string"
        ? data.detail
        : JSON.stringify(data.detail);
    }
    if (data.errors) {
      return typeof data.errors === "string"
        ? data.errors
        : JSON.stringify(data.errors);
    }
  }
  if (rawText && rawText.trim()) {
    return `HTTP ${status}: ${rawText.trim()}`;
  }
  return `HTTP ${status}`;
}

function getStoredOrUrlUsername(userProp, routeParamUsername) {
  if (userProp?.username) return String(userProp.username);
  if (routeParamUsername) return decodeURIComponent(String(routeParamUsername));
  try {
    const saved =
      sessionStorage.getItem("selected_edit_user") ||
      localStorage.getItem("selected_edit_user");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.username) return String(parsed.username);
    }
  } catch (_) {
    // ignore storage errors
  }
  const parts = window.location.pathname.split("/").filter(Boolean);
  const editIdx = parts.findIndex((p) => p === "edit" || p === "update");
  if (editIdx !== -1 && parts[editIdx + 1]) {
    return decodeURIComponent(parts[editIdx + 1]);
  }
  return "";
}

async function fetchSingleUser(targetUsername) {
  for (const baseUrl of API_CANDIDATES) {
    try {
      const singleRes = await fetch(
        `${baseUrl}/${encodeURIComponent(targetUsername)}?refresh=1`,
        { method: "GET", headers: { "Content-Type": "application/json" } }
      );
      if (singleRes.ok) {
        const data = await singleRes.json().catch(() => null);
        if (data && typeof data === "object") {
          return data.user || data;
        }
      }
    } catch (_) {
      // try next candidate
    }
  }

  for (const baseUrl of API_CANDIDATES) {
    try {
      const listRes = await fetch(`${baseUrl}?refresh=1`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });
      if (listRes.ok) {
        const data = await listRes.json().catch(() => []);
        const list = Array.isArray(data) ? data : data.users || [];
        const matched = list.find(
          (u) =>
            String(u.username || "").toLowerCase() ===
            String(targetUsername).toLowerCase()
        );
        if (matched) return matched;
      }
    } catch (_) {
      // try next candidate
    }
  }

  return null;
}

export default function UpdateUserPage({
  user,
  onBackToList,
  onUserUpdated,
  onSelectUser,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { username: routeUsername } = useParams();
  const initialUser = user || location.state?.user || null;

  const [username, setUsername] = useState("");
  const [accessLevel, setAccessLevel] = useState("manager");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function applyUserValues(u) {
    if (!u) return;
    setUsername(u.username || "");
    setAccessLevel(normalizeAccessLevelValue(u.access_level));
    setEmail(u.email || "");
    setPhone(String(u.phone || "").replace(/\D/g, ""));
    setPassword("");
    setConfirmPassword("");
    setError("");
  }

  function handlePhoneChange(e) {
    const digitsOnly = e.target.value.replace(/\D/g, "");
    setPhone(digitsOnly);
  }

  function handleBackClick() {
    if (onBackToList) {
      onBackToList();
      return;
    }
    navigate("/users");
  }

  useEffect(() => {
    let active = true;

    async function hydrateUser() {
      if (initialUser && initialUser.username) {
        applyUserValues(initialUser);
        try {
          sessionStorage.setItem(
            "selected_edit_user",
            JSON.stringify(initialUser)
          );
        } catch (_) {
          // ignore storage errors
        }
      }

      const targetName = getStoredOrUrlUsername(initialUser, routeUsername);
      if (!targetName) return;

      if (!initialUser || !initialUser.email) {
        try {
          const cachedRaw =
            sessionStorage.getItem("selected_edit_user") ||
            localStorage.getItem("selected_edit_user");
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            if (cached?.username === targetName && active) {
              applyUserValues(cached);
            }
          }
        } catch (_) {
          // ignore storage errors
        }
      }

      const freshUser = await fetchSingleUser(targetName);
      if (freshUser && active) {
        applyUserValues(freshUser);
      }
    }

    hydrateUser();
    return () => {
      active = false;
    };
  }, [initialUser, routeUsername]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const targetUsername = (initialUser?.username || username).trim();
    if (!targetUsername) {
      setError("Username is required");
      return;
    }

    const cleanedPhone = phone.replace(/\D/g, "");
    if (cleanedPhone && !/^\d+$/.test(cleanedPhone)) {
      setError("Phone number must contain digits only");
      return;
    }

    if (password || confirmPassword) {
      if (!password) {
        setError("Password is required");
        return;
      }
      if (!confirmPassword) {
        setError("Confirm Password is required");
        return;
      }
      if (password !== confirmPassword) {
        setError("Password and Confirm Password do not match");
        return;
      }
    }

    const normalizedAccessLevel = normalizeAccessLevelValue(accessLevel);

    const payload = {
      access_level: normalizedAccessLevel,
      email: email.trim() || null,
      phone: cleanedPhone || null,
    };

    if (password) {
      payload.password = password;
      payload.confirm_password = confirmPassword;
    }

    setSubmitting(true);
    let updatedUser = null;
    let lastErrorMessage = "Failed to update user";

    for (const baseUrl of API_CANDIDATES) {
      try {
        const res = await fetch(
          `${baseUrl}/${encodeURIComponent(targetUsername)}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );

        const rawText = await res.text();
        let parsedData = null;
        try {
          parsedData = rawText ? JSON.parse(rawText) : null;
        } catch (_) {
          parsedData = null;
        }

        if (res.ok) {
          updatedUser = (parsedData && parsedData.user) || {
            ...(initialUser || {}),
            username: targetUsername,
            access_level: normalizedAccessLevel,
            email: email.trim(),
            phone: cleanedPhone,
          };
          break;
        }

        lastErrorMessage = extractErrorMessage(parsedData, rawText, res.status);

        if (res.status >= 400 && res.status < 500) {
          break;
        }
      } catch (err) {
        lastErrorMessage = err?.message || "Failed to fetch";
      }
    }

    setSubmitting(false);

    if (!updatedUser) {
      setError(lastErrorMessage);
      return;
    }

    if (onSelectUser) onSelectUser(updatedUser);
    if (onUserUpdated) {
      onUserUpdated(`User "${targetUsername}" updated successfully`);
    } else if (onBackToList) {
      onBackToList();
    } else {
      navigate("/users");
    }
  }

  return (
    <>
      <Navbar />
      <div className="page-container" style={{ paddingTop: "175px" }}>
        <div
          style={{
            maxWidth: "760px",
            width: "100%",
            margin: "0 auto",
            padding: "8px 0 24px",
          }}
        >
          <h1 className="page-title">Update User</h1>

          {error && <div className="alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "18px" }}>
              <label
                htmlFor="updUsername"
                style={{
                  display: "block",
                  marginBottom: "7px",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#222222",
                  textAlign: "left",
                }}
              >
                Username
              </label>
              <input
                id="updUsername"
                type="text"
                value={username}
                disabled
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "15px",
                  border: "1px solid #cfd6dc",
                  borderRadius: "4px",
                  backgroundColor: "#e9edf2",
                  color: "#333333",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: "18px" }}>
              <label
                htmlFor="updAccessLevel"
                style={{
                  display: "block",
                  marginBottom: "7px",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#222222",
                  textAlign: "left",
                }}
              >
                Access Level
              </label>
              <select
                id="updAccessLevel"
                value={accessLevel}
                onChange={(e) => setAccessLevel(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "15px",
                  border: "1px solid #cfd6dc",
                  borderRadius: "4px",
                  backgroundColor: "#ffffff",
                  boxSizing: "border-box",
                }}
              >
                <option value="manager">manager</option>
                <option value="supervisor">supervisor</option>
                <option value="operator">operator</option>
              </select>
            </div>

            <div style={{ marginBottom: "18px" }}>
              <label
                htmlFor="updEmail"
                style={{
                  display: "block",
                  marginBottom: "7px",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#222222",
                  textAlign: "left",
                }}
              >
                Email
              </label>
              <input
                id="updEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "15px",
                  border: "1px solid #cfd6dc",
                  borderRadius: "4px",
                  backgroundColor: "#ffffff",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: "18px" }}>
              <label
                htmlFor="updPhone"
                style={{
                  display: "block",
                  marginBottom: "7px",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#222222",
                  textAlign: "left",
                }}
              >
                Phone
              </label>
              <input
                id="updPhone"
                type="text"
                inputMode="numeric"
                value={phone}
                onChange={handlePhoneChange}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "15px",
                  border: "1px solid #cfd6dc",
                  borderRadius: "4px",
                  backgroundColor: "#ffffff",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: "18px" }}>
              <label
                htmlFor="updPassword"
                style={{
                  display: "block",
                  marginBottom: "7px",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#222222",
                  textAlign: "left",
                }}
              >
                Password
              </label>
              <input
                id="updPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "15px",
                  border: "1px solid #cfd6dc",
                  borderRadius: "4px",
                  backgroundColor: "#ffffff",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: "22px" }}>
              <label
                htmlFor="updConfirmPassword"
                style={{
                  display: "block",
                  marginBottom: "7px",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#222222",
                  textAlign: "left",
                }}
              >
                Confirm Password
              </label>
              <input
                id="updConfirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  fontSize: "15px",
                  border: "1px solid #cfd6dc",
                  borderRadius: "4px",
                  backgroundColor: "#ffffff",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
              <button type="submit" className="btn-blue" disabled={submitting}>
                {submitting ? "Updating..." : "Update"}
              </button>
              <button
                type="button"
                className="btn-blue"
                onClick={handleBackClick}
              >
                Back to Employee Details
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}