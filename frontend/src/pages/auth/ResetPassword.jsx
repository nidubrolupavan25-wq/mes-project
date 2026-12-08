
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    verifyResetOTP,
    resetPassword
} from "../../services/authService";

import "../../styles/auth/ResetPassword.css";

function ResetPassword() {

    const navigate = useNavigate();

    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [resetToken, setResetToken] = useState("");
    const [verified, setVerified] = useState(false);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const username = sessionStorage.getItem("resetUsername");

    const handleVerify = async (e) => {

        e.preventDefault();
        setLoading(true);
        setError("");
        setMessage("");

        try {

            const response = await verifyResetOTP({
                username,
                otp
            });

            setResetToken(response.data.reset_token);
            setVerified(true);

            setMessage("OTP verified successfully");

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "OTP verification failed"
            );

        } finally {
            setLoading(false);
        }
    };

    const handleReset = async (e) => {

        e.preventDefault();
        setError("");
        setMessage("");

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setLoading(true);

        try {

            const response = await resetPassword({
                new_password: newPassword,
                confirm_password: confirmPassword
            }, resetToken);

            setMessage(response.data.message);

            sessionStorage.removeItem("resetUsername");

            sessionStorage.removeItem("twoFactorToken");

            setTimeout(() => {
                navigate("/login");
            }, 1500);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Password reset failed"
            );

        } finally {
            setLoading(false);
        }
    };

    if (!username) {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <h2>Reset Password</h2>
                    <p>Please request a verification code first.</p>
                    <Link to="/forgot-password">
                        Forgot Password
                    </Link>
                </div>
            </div>
        );
    }

    return (

        <div className="auth-page">

            <div className="auth-card">

                <div className="auth-logo">
                    <img
                        src="/jhaishnalogo_1.png"
                        alt="Logo"
                    />
                </div>

                <h2>Reset Password</h2>

                {!verified ? (

                    <form onSubmit={handleVerify}>

                        <div className="auth-group">
                            <label>Verification Code</label>

                            <input
                                type="text"
                                maxLength="6"
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, ""))
                                }
                                required
                            />
                        </div>

                        <button type="submit" disabled={loading}>
                            {loading ? "Verifying..." : "Verify OTP"}
                        </button>

                    </form>

                ) : (

                    <form onSubmit={handleReset}>

                        <div className="auth-group">
                            <label>New Password</label>

                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) =>
                                    setNewPassword(e.target.value)
                                }
                                minLength="8"
                                required
                            />
                        </div>

                        <div className="auth-group">
                            <label>Confirm Password</label>

                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                minLength="8"
                                required
                            />
                        </div>

                        <button type="submit" disabled={loading}>
                            {loading ? "Updating..." : "Reset Password"}
                        </button>

                    </form>

                )}

                {message && (
                    <p className="success-message">{message}</p>
                )}

                {error && (
                    <p className="error-message">{error}</p>
                )}

                <Link
                    to="/login"
                    className="auth-button-link"
                >
                    Back to Login
                </Link>

            </div>

        </div>
    );
}

export default ResetPassword;
