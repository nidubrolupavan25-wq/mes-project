
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api/auth",
  headers: {
    "Content-Type": "application/json"
  },
  withCredentials: true
});

// Login
export const loginUser = (data) => {
  return API.post("/login", data);
};

// Generate QR code for first-time 2FA setup
export const setupTwoFactor = (challengeToken) => {
  return API.post("/2fa/setup", {
    challenge_token: challengeToken
  });
};

// Verify Google Authenticator OTP
export const verifyTwoFactor = (otp, challengeToken, setupToken = null) => {
  return API.post("/2fa/verify", {
    otp: String(otp).trim(),
    challenge_token: challengeToken,
    ...(setupToken ? { setup_token: setupToken } : {})
  });
};

// Forgot password
export const forgotPassword = (data) => {
  return API.post("/forgot-password", data);
};

// Verify reset code
export const verifyResetOTP = (data) => {
  return API.post("/verify-reset-code", data);
};

// Reset password
export const resetPassword = (data) => {
  return API.post("/reset-password", data);
};

// Current logged-in user
export const getCurrentUser = () => {
  return API.get("/me");
};

// Logout
export const logoutUser = () => {
  return API.post("/logout");
};
