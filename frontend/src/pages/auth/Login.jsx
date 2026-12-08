
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { loginUser } from "../../services/authService";
import "../../styles/auth/Login.css";

function Login() {
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await loginUser({
                username,
                password
            });

            sessionStorage.setItem(
                "twoFactorToken",
                response.data.challenge_token
            );

            sessionStorage.setItem(
                "twoFactorSetupRequired",
                String(response.data.setup_required)
            );

            navigate("/two-factor");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Login failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">

                <div className="auth-logo">
                    <img
                        src="/images/jhaishna_logo2.png"
                        alt="Jhaishna Logo"
                    />
                </div>

                <h2>MES Login</h2>

                <form onSubmit={handleSubmit}>

                    <div className="auth-group">
                        <label>Username</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>

                    <div className="auth-group">
                        <label>Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    {error && (
                        <div className="auth-error">
                            {error}
                        </div>
                    )}

                    <div className="forgot-link">
                        <Link to="/forgot-password">
                            Forgot Password?
                        </Link>
                    </div>

                    <button type="submit" disabled={loading}>
                        {loading ? "Please wait..." : "Login"}
                    </button>

                </form>

                <div className="powered-by">
                    <a href="https://www.jhaishna.com/">
                        Powered by Jhaishna
                    </a>
                </div>

            </div>
        </div>
    );
}

export default Login;
