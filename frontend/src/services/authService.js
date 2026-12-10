
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:8000/api/auth",
  headers: {
    "Content-Type": "application/json"
  },
  withCredentials: true
});

// Login
export const loginUser = (data) => API.post("/login", data);

// Generate QR code
export const setupTwoFactor = (challengeToken) =>
  API.post("/2fa/setup", {
    challenge_token: challengeToken
  });

// Verify OTP
export const verifyTwoFactor = (otp, challengeToken, setupToken = null) =>
  API.post("/2fa/verify", {
    otp: String(otp).trim(),
    challenge_token: challengeToken,
    ...(setupToken ? { setup_token: setupToken } : {})
  });

// Forgot password
export const forgotPassword = (data) =>
  API.post("/forgot-password", data);

// Verify reset code
export const verifyResetOTP = (data) =>
  API.post("/verify-reset-code", data);

// Reset password
export const resetPassword = (data) =>
  API.post("/reset-password", data);

// Current user
export const getCurrentUser = () => API.get("/me");

// Logout
export const logoutUser = () => API.post("/logout");
