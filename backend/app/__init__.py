
import os
from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()


def create_app():

    app = Flask(__name__)

    # Existing Authentication Configuration
    app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")

    if not app.config["SECRET_KEY"]:
        raise RuntimeError("SECRET_KEY is missing in .env file")

    app.config["SESSION_COOKIE_HTTPONLY"] = True
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    app.config["SESSION_COOKIE_SECURE"] = False

    # Existing CORS Configuration + Recipe Management Frontend Port
    allowed_origins = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173"
    ).split(",")

    # Allow current frontend ports without removing existing origins
    allowed_origins.extend([
        "http://localhost:5174",
        "http://127.0.0.1:5174"
    ])

    allowed_origins = list(set(
        origin.strip()
        for origin in allowed_origins
        if origin.strip()
    ))

    CORS(
        app,
        origins=allowed_origins,
        supports_credentials=True
    )

    # Existing Authentication Blueprint
    from app.routes.auth_routes import auth_bp

    app.register_blueprint(auth_bp)

    # New Recipe Management Blueprint
    from app.routes.recipe_routes import recipe_bp

    app.register_blueprint(recipe_bp)

    # Existing Home API
    @app.route("/")
    def home():
        return jsonify({
            "success": True,
            "message": "MES Backend API is running"
        })

    return app
