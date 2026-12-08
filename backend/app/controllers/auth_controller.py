import bcrypt
import pyotp
from werkzeug.security import check_password_hash
from app.config.database import get_db_conn


def verify_password(stored_password, entered_password):
    """Verify BCrypt, PBKDF2 or scrypt password hashes."""

    if not stored_password or not entered_password:
        return False

    stored_password = str(stored_password).strip()

    if stored_password.startswith(("$2a$", "$2b$", "$2y$")):
        try:
            normalized_hash = stored_password.replace(
                "$2y$", "$2b$", 1
            )

            return bcrypt.checkpw(
                entered_password.encode("utf-8"),
                normalized_hash.encode("utf-8")
            )

        except (ValueError, TypeError) as error:
            print("Bcrypt verification error:", error)
            return False

    if stored_password.startswith(("pbkdf2:", "scrypt:")):
        try:
            return check_password_hash(
                stored_password,
                entered_password
            )
        except Exception as error:
            print("Password verification error:", error)
            return False

    print("Unsupported password hash format")
    return False


def login_user(username, password):
    """Check username and password from PostgreSQL."""

    try:
        with get_db_conn() as conn:
            user = conn.execute(
                """
                SELECT
                    id,
                    username,
                    password,
                    access_level::text AS role,
                    email,
                    mes_secret
                FROM public.users
                WHERE username = %s
                LIMIT 1
                """,
                (username,)
            ).fetchone()

        if not user:
            return {
                "success": False,
                "message": "Invalid username or password"
            }, 401

        if not verify_password(user["password"], password):
            return {
                "success": False,
                "message": "Invalid username or password"
            }, 401

        return {
            "success": True,
            "message": "Password verified",
            "user": {
                "id": user["id"],
                "username": user["username"],
                "role": user["role"],
                "email": user["email"],
                "setup_required": not bool(user["mes_secret"])
            }
        }, 200

    except Exception as error:
        print("Login controller error:", error)

        return {
            "success": False,
            "message": "Login failed due to server error"
        }, 500


def get_user_by_id(user_id):
    """Fetch user details for 2FA."""

    with get_db_conn() as conn:
        return conn.execute(
            """
            SELECT
                id,
                username,
                access_level::text AS role,
                email,
                mes_secret
            FROM public.users
            WHERE id = %s
            LIMIT 1
            """,
            (user_id,)
        ).fetchone()


def save_two_factor_secret(user_id, secret):
    """Save verified authenticator secret in PostgreSQL."""

    with get_db_conn() as conn:
        cur = conn.execute(
            """
            UPDATE public.users
            SET mes_secret = %s
            WHERE id = %s
            """,
            (secret, user_id)
        )

        if cur.rowcount != 1:
            raise Exception("User not found")


def verify_totp(secret, otp):
    """Verify Google Authenticator 6-digit OTP."""

    if not secret or not otp:
        return False

    if not str(otp).isdigit() or len(str(otp)) != 6:
        return False

    try:
        totp = pyotp.TOTP(secret)

        return totp.verify(
            str(otp),
            valid_window=1
        )

    except Exception as error:
        print("TOTP verification error:", error)
        return False