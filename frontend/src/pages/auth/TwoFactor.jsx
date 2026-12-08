import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    setupTwoFactor,
    verifyTwoFactor
} from "../../services/authService";

import "../../styles/auth/TwoFactor.css";

function TwoFactor() {
    const navigate = useNavigate();

    const [otp, setOtp] = useState("");
    const [qrCode, setQrCode] = useState("");
    const [setupToken, setSetupToken] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [setupLoading, setSetupLoading] = useState(false);

    const token = sessionStorage.getItem("twoFactorToken");

    const setupRequired =
        sessionStorage.getItem("twoFactorSetupRequired") === "true";

    useEffect(() => {
        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        if (setupRequired) {
            setSetupLoading(true);

            setupTwoFactor(token)
                .then((response) => {
                    setQrCode(response.data.qr_code);
                    setSetupToken(response.data.setup_token);
                })
                .catch((err) => {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load 2FA setup"
                    );
                })
                .finally(() => {
                    setSetupLoading(false);
                });
        }
    }, [token, setupRequired, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!token) {
            setError("Login session expired. Please login again.");
            navigate("/login");
            return;
        }

        if (!/^\d{6}$/.test(otp)) {
            setError("Please enter a valid 6-digit code.");
            return;
        }

        setError("");
        setLoading(true);

        try {
            const response = await verifyTwoFactor(
                otp,
                token,
                setupRequired ? setupToken : null
            );

            if (response.data.success) {
                sessionStorage.setItem(
                    "loggedInUser",
                    JSON.stringify(response.data.user)
                );

                sessionStorage.setItem(
                    "accessToken",
                    response.data.access_token || response.data.token || "authenticated"
                );

                sessionStorage.removeItem("twoFactorToken");
                sessionStorage.removeItem("twoFactorSetupRequired");

                window.location.replace("/dashboard");
                return;
            }
        } catch (err) {
            console.error(
                "2FA verification error:",
                err.response?.data || err
            );

            setError(
                err.response?.data?.message ||
                "Verification failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card twofa-card">

                <h2>2FA Verification</h2>

                {setupRequired ? (
                    <>
                        <p className="twofa-description">
                            Scan this QR code using your Google Authenticator app.
                        </p>

                        {setupLoading && (
                            <p>Generating QR code...</p>
                        )}

                        {qrCode && (
                            <div className="qr-container">
                                <img
                                    src={qrCode}
                                    alt="Google Authenticator QR Code"
                                />
                            </div>
                        )}

                        <p className="twofa-description">
                            Enter the six-digit code from your authenticator app.
                        </p>
                    </>
                ) : (
                    <p className="twofa-description">
                        Enter the 6-digit code from your Google Authenticator app.
                    </p>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="auth-group">
                        <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            placeholder="Enter 6-digit code"
                            value={otp}
                            onChange={(e) => {
                                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                                setError("");
                            }}
                            maxLength={6}
                            required
                        />
                    </div>

                    {error && (
                        <p className="error-message">{error}</p>
                    )}

                    <button
                        type="submit"
                        disabled={
                            loading ||
                            otp.length !== 6 ||
                            (setupRequired && (!setupToken || setupLoading))
                        }
                    >
                        {loading ? "Verifying..." : "Verify"}
                    </button>
                </form>

            </div>
        </div>
    );
}

export default TwoFactor;