import os
from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from app.routes.product_routes import product_bp

load_dotenv()

app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "dev-secret-change-in-prod")

frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
CORS(app, origins=[frontend_origin], supports_credentials=True)

app.register_blueprint(product_bp)

# Uncomment once your teammate's auth controller/routes are ready:
from app.routes.auth_routes import auth_bp
app.register_blueprint(auth_bp)


from app.routes.dashboard_routes import dashboard_bp
app.register_blueprint(dashboard_bp)


@app.get("/api/health")
def health_check():
    return jsonify({"status": "ok"}), 200


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=True)



app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "mes-local-dev-secret-key")
app.config.update(
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=False,
    SESSION_COOKIE_HTTPONLY=True,
)