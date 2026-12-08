
from flask import Blueprint, request, jsonify, session, current_app
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

import pyotp
import qrcode
import io
import base64

from app.controllers.auth_controller import (
    login_user,
    get_user_by_id,
    save_two_factor_secret,
    verify_totp
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def get_serializer():
    return URLSafeTimedSerializer(
        current_app.config["SECRET_KEY"],
        salt="mes-two-factor-challenge"
    )


def read_token(token):
    if not token or not isinstance(token, str):
        return None

    try:
        return get_serializer().loads(token, max_age=600)
    except (SignatureExpired, BadSignature):
        return None


def generate_qr_code(uri):
    qr = qrcode.QRCode(
        version=1,
        box_size=8,
        border=4
    )
    qr.add_data(uri)
    qr.make(fit=True)

    image = qr.make_image(
        fill_color="black",
        back_color="white"
    )

    buffer = io.BytesIO()
    image.save(buffer, format="PNG")

    encoded = base64.b64encode(
        buffer.getvalue()
    ).decode("utf-8")

    return f"data:image/png;base64,{encoded}"


def get_request_data():
    """
    Accept JSON object only.
    Prevents: 'int' object has no attribute 'get'
    """
    data = request.get_json(silent=True)

    if isinstance(data, dict):
        return data

    return {}


@auth_bp.route("/login", methods=["POST"])
def login():
    data = get_request_data()

    username = str(data.get("username", "")).strip()
    password = data.get("password", "")

    if not username or not password:
        return jsonify({
            "success": False,
            "message": "Username and password are required"
        }), 400

    result, status_code = login_user(username, password)

    if status_code != 200:
        return jsonify(result), status_code

    user = result["user"]

    challenge_token = get_serializer().dumps({
        "user_id": user["id"],
        "purpose": "two_factor"
    })

    return jsonify({
        "success": True,
        "message": "Password verified. 2FA required.",
        "challenge_token": challenge_token,
        "setup_required": user["setup_required"]
    }), 200


@auth_bp.route("/2fa/setup", methods=["POST"])
def setup_two_factor():
    data = get_request_data()

    challenge_token = data.get("challenge_token")
    token_data = read_token(challenge_token)

    if (
        not token_data
        or token_data.get("purpose") != "two_factor"
    ):
        return jsonify({
            "success": False,
            "message": "Invalid or expired login session. Please login again."
        }), 401

    try:
        user = get_user_by_id(token_data["user_id"])

        if not user:
            return jsonify({
                "success": False,
                "message": "User not found"
            }), 404

        if user.get("mes_secret"):
            return jsonify({
                "success": False,
                "message": "Two-factor authentication is already configured"
            }), 409

        secret = pyotp.random_base32()

        totp = pyotp.TOTP(secret)

        provisioning_uri = totp.provisioning_uri(
            name=user.get("email") or user["username"],
            issuer_name="Jhaishna MES"
        )

        qr_code = generate_qr_code(provisioning_uri)

        setup_token = get_serializer().dumps({
            "user_id": user["id"],
            "purpose": "two_factor_setup",
            "secret": secret
        })

        return jsonify({
            "success": True,
            "qr_code": qr_code,
            "setup_token": setup_token,
            "message": "Scan QR code using Google Authenticator"
        }), 200

    except Exception as error:
        current_app.logger.exception("2FA setup error")

        return jsonify({
            "success": False,
            "message": "Unable to generate 2FA setup"
        }), 500


@auth_bp.route("/2fa/verify", methods=["POST"])
def verify_two_factor():
    data = get_request_data()

    # Accept OTP as string or number, but normalize it to string.
    otp_value = data.get("otp", "")
    otp = str(otp_value).strip()

    challenge_token = data.get("challenge_token")
    setup_token = data.get("setup_token")

    if not otp.isdigit() or len(otp) != 6:
        return jsonify({
            "success": False,
            "message": "Enter a valid 6-digit verification code"
        }), 400

    try:
        # FIRST-TIME 2FA SETUP
        if setup_token:
            token_data = read_token(setup_token)

            if (
                not token_data
                or token_data.get("purpose") != "two_factor_setup"
            ):
                return jsonify({
                    "success": False,
                    "message": "Invalid or expired setup session. Please login again."
                }), 401

            user_id = token_data["user_id"]
            secret = token_data["secret"]

            if not verify_totp(secret, otp):
                return jsonify({
                    "success": False,
                    "message": "Invalid verification code. Check Google Authenticator."
                }), 401

            # Save secret only after successful first verification.
            save_two_factor_secret(user_id, secret)

        # EXISTING USER 2FA VERIFICATION
        else:
            token_data = read_token(challenge_token)

            if (
                not token_data
                or token_data.get("purpose") != "two_factor"
            ):
                return jsonify({
                    "success": False,
                    "message": "Invalid or expired login session. Please login again."
                }), 401

            user_id = token_data["user_id"]

            user = get_user_by_id(user_id)

            if not user:
                return jsonify({
                    "success": False,
                    "message": "User not found"
                }), 404

            if not user.get("mes_secret"):
                return jsonify({
                    "success": False,
                    "message": "2FA is not configured for this account"
                }), 400

            if not verify_totp(user["mes_secret"], otp):
                return jsonify({
                    "success": False,
                    "message": "Invalid verification code. Try the latest code from Google Authenticator."
                }), 401

        # Reload user after setup/verification.
        user = get_user_by_id(user_id)

        if not user:
            return jsonify({
                "success": False,
                "message": "User not found"
            }), 404

        # Create login session only after successful 2FA.
        session.clear()
        session["user_id"] = user["id"]
        session["username"] = user["username"]
        session["role"] = user["role"]

        return jsonify({
            "success": True,
            "message": "Two-factor verification successful",
            "user": {
                "id": user["id"],
                "username": user["username"],
                "role": user["role"],
                "email": user.get("email")
            }
        }), 200

    except Exception:
        current_app.logger.exception("2FA verification error")

        return jsonify({
            "success": False,
            "message": "Verification failed due to a server error"
        }), 500


@auth_bp.route("/me", methods=["GET"])
def current_user():
    if "user_id" not in session:
        return jsonify({
            "success": False,
            "message": "Not logged in"
        }), 401

    return jsonify({
        "success": True,
        "user": {
            "id": session["user_id"],
            "username": session["username"],
            "role": session["role"]
        }
    }), 200


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()

    return jsonify({
        "success": True,
        "message": "Logged out successfully"
    }), 200
