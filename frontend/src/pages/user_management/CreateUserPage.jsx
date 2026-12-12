import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import "../../styles/auth/manage_users.css";

const API_CANDIDATES = [
  "http://127.0.0.1:8000/api/users",
  "http://localhost:8000/api/users",
];

const VALID_ACCESS_LEVELS = ["manager", "supervisor", "operator"];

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

export default function CreateUserPage({
  onBackToList,
  onUserCreated,
  onSelectUser,
}) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [accessLevel, setAccessLevel] = useState("manager");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handlePhoneChange(e) {
    const digitsOnly = e.target.value.replace(/\D/g, "");
    setPhone(digitsOnly);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.replace(/\D/g, "");
    const normalizedAccessLevel = VALID_ACCESS_LEVELS.includes(
      String(accessLevel || "").toLowerCase()
    )
      ? String(accessLevel).toLowerCase()
      : "operator";

    if (!trimmedUsername) {
      setError("Employee Name is required");
      return;
    }
    if (trimmedPhone && !/^\d+$/.test(trimmedPhone)) {
      setError("Phone number must contain digits only");
      return;
    }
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

    setSubmitting(true);
    let createdUser = null;
    let lastErrorMessage = "Failed to create user";

    for (const baseUrl of API_CANDIDATES) {
      try {
        const res = await fetch(baseUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: trimmedUsername,
            access_level: normalizedAccessLevel,
            email: trimmedEmail || null,
            phone: trimmedPhone || null,
            password,
            confirm_password: confirmPassword,
          }),
        });

        const rawText = await res.text();
        let parsedData = null;
        try {
          parsedData = rawText ? JSON.parse(rawText) : null;
        } catch (_) {
          parsedData = null;
        }

        if (res.ok) {
          createdUser = (parsedData && parsedData.user) || {
            username: trimmedUsername,
            access_level: normalizedAccessLevel,
            email: trimmedEmail,
            phone: trimmedPhone,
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

    if (!createdUser) {
      setError(lastErrorMessage);
      return;
    }

    if (onSelectUser) onSelectUser(createdUser);
    if (onUserCreated) {
      onUserCreated(`User "${trimmedUsername}" created successfully`);
    } else if (onBackToList) {
      onBackToList();
    } else {
      navigate("/users");
    }
  }

  function handleDisplayDetails() {
    const previewUser = {
      username: username.trim() || "jhaishna",
      access_level: accessLevel,
      email: email.trim() || "-",
      phone: phone.trim() || "-",
    };
    if (onSelectUser) onSelectUser(previewUser);
    if (onBackToList) {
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
          <h1 className="page-title">Create User</h1>

          {error && <div className="alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "18px" }}>
              <label
                htmlFor="empName"
                style={{
                  display: "block",
                  marginBottom: "7px",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#222222",
                  textAlign: "left",
                }}
              >
                Employee Name
              </label>
              <input
                id="empName"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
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
                htmlFor="accessLevel"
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
                id="accessLevel"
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
                htmlFor="empEmail"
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
                id="empEmail"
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
                htmlFor="empPhone"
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
                id="empPhone"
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
                htmlFor="empPassword"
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
                id="empPassword"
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
                htmlFor="empConfirmPassword"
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
                id="empConfirmPassword"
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
                {submitting ? "Submitting..." : "Submit"}
              </button>
              <button
                type="button"
                className="btn-blue"
                onClick={handleDisplayDetails}
              >
                Display Employee details
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}