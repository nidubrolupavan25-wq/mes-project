
import React, { useState } from "react";
import { Link } from "react-router-dom";
import "../../styles/auth/ForgotPassword.css";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000";

function ForgotPassword() {
    const [username, setUsername] = useState("");
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!username.trim()) {
            setMessage("Please enter your username.");
            setMessageType("error");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/auth/forgot-password`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        username: username.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (response.ok && data.success) {
                setMessage(
                    data.message || "Verification code sent successfully."
                );
                setMessageType("success");
            } else {
                setMessage(data.message || "Unable to send verification code.");
                setMessageType("error");
            }
        } catch (error) {
            console.error("Forgot password error:", error);
            setMessage("Unable to connect to the server. Please try again.");
            setMessageType("error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="forgot-page">
            <div className="forgot-container">

                <div className="forgot-logo">
                    <img
                        src="/images/jhaishna_logo2.png"
                        alt="Jhaishna Logo"
                    />
                </div>

                <h2 className="forgot-heading">
                    Forgot Password
                </h2>

                <form onSubmit={handleSubmit}>

                    <div className="forgot-form-group">
                        <label htmlFor="username">Username</label>

                        <input
                            type="text"
                            id="username"
                            name="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoComplete="username"
                            required
                        />
                    </div>

                    {message && (
                        <div className={`forgot-message ${messageType}`}>
                            {message}
                        </div>
                    )}

                    <div className="forgot-button-group">
                        <button
                            type="submit"
                            className="forgot-button"
                            disabled={loading}
                        >
                            {loading ? "Sending..." : "Send Verification Code"}
                        </button>
                    </div>

                    <div className="forgot-button-group">
                        <Link to="/login" className="forgot-back-button">
                            Back to Login
                        </Link>
                    </div>

                    <div className="forgot-footer">
                        <a
                            href="https://www.jhaishna.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Powered by Jhaishna
                        </a>
                    </div>

                </form>
            </div>
        </div>
    );
}

export default ForgotPassword;
