import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";

import { loginUser } from "../../services/authService";
import "../../styles/auth/Login.css";

function generateCaptchaDigits(length = 6) {
    let digits = "";
    for (let i = 0; i < length; i++) {
        digits += Math.floor(Math.random() * 10);
    }
    return digits;
}

function Login() {
    const navigate = useNavigate();
    const canvasRef = useRef(null);

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [captchaText, setCaptchaText] = useState("");
    const [captchaInput, setCaptchaInput] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const drawCaptchaCanvas = useCallback((code) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const width = canvas.width;
        const height = canvas.height;

        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);

        // Draw digits with slight tilt/offset like reference screenshot
        for (let i = 0; i < code.length; i++) {
            const char = code[i];
            const x = 14 + i * 18;
            const y = 24 + ((i % 2 === 0 ? -1 : 1) * 2);
            const angle = ((i % 3) - 1) * 0.14;

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            ctx.font = "500 18px Arial, sans-serif";
            ctx.fillStyle = "#111111";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(char, 0, 0);
            ctx.restore();
        }

        // Draw diagonal strikethrough line across captcha
        ctx.beginPath();
        ctx.moveTo(6, height - 8);
        ctx.lineTo(width - 10, 12);
        ctx.strokeStyle = "#444444";
        ctx.lineWidth = 1.3;
        ctx.stroke();
    }, []);

    const refreshCaptcha = useCallback(() => {
        const nextCode = generateCaptchaDigits(6);
        setCaptchaText(nextCode);
        setCaptchaInput("");
        drawCaptchaCanvas(nextCode);
    }, [drawCaptchaCanvas]);

    useEffect(() => {
        refreshCaptcha();
    }, [refreshCaptcha]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (captchaInput.trim() !== captchaText) {
            setError("Invalid captcha. Please try again.");
            refreshCaptcha();
            return;
        }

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

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Login failed. Please try again."
            );
            refreshCaptcha();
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

                    <div className="auth-group">
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "10px",
                                marginBottom: "8px"
                            }}
                        >
                            <canvas
                                ref={canvasRef}
                                width={130}
                                height={38}
                                aria-label="Captcha image"
                            />
                            <button
                                type="button"
                                className="captcha-refresh-btn"
                                onClick={refreshCaptcha}
                            >
                                Refresh
                            </button>
                        </div>
                        <input
                            type="text"
                            placeholder="Enter Captcha"
                            value={captchaInput}
                            onChange={(e) => setCaptchaInput(e.target.value)}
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