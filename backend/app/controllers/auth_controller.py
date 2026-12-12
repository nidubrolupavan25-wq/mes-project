import bcrypt
import pyotp

from werkzeug.security import check_password_hash
from psycopg2.extras import RealDictCursor

from app.config.database import get_db_connection


def verify_password(stored_password, entered_password):
    """Verify BCrypt, PBKDF2, scrypt hashes, or plain-text fallback."""

    if not stored_password or not entered_password:
        return False

    stored_str = str(stored_password).strip()
    entered_str = str(entered_password)

    if stored_str.startswith(("$2a$", "$2b$", "$2y$")):
        try:
            normalized_hash = stored_str.replace(
                "$2y$", "$2b$", 1
            )

            return bcrypt.checkpw(
                entered_str.encode("utf-8"),
                normalized_hash.encode("utf-8")
            )

        except (ValueError, TypeError) as error:
            print("Bcrypt verification error:", error)
            return False

    if stored_str.startswith(("pbkdf2:", "scrypt:")):
        try:
            return check_password_hash(
                stored_str,
                entered_str
            )
        except Exception as error:
            print("Password verification error:", error)
            return False

    # Fallback for newly created users stored as plain text
    return stored_str == entered_str.strip()


def login_user(username, password):
    """Check username and password from PostgreSQL."""

    connection = get_db_connection()

    if connection is None:
        return {
            "success": False,
            "message": "Database connection failed"
        }, 500

    clean_username = (username or "").strip()

    try:
        cursor = connection.cursor(
            cursor_factory=RealDictCursor
        )

        cursor.execute(
            """
            SELECT
                id,
                username,
                password,
                access_level::text AS role,
                email,
                mes_secret
            FROM public.users
            WHERE LOWER(REPLACE(TRIM(username), ' ', '')) = LOWER(REPLACE(%s, ' ', ''))
               OR LOWER(TRIM(username)) = LOWER(%s)
            LIMIT 1
            """,
            (clean_username, clean_username)
        )

        user = cursor.fetchone()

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

    finally:
        connection.close()


def get_user_by_id(user_id):
    """Fetch user details for 2FA."""

    connection = get_db_connection()

    if connection is None:
        raise Exception("Database connection failed")

    try:
        cursor = connection.cursor(
            cursor_factory=RealDictCursor
        )

        cursor.execute(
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
        )

        return cursor.fetchone()

    finally:
        connection.close()


def save_two_factor_secret(user_id, secret):
    """Save verified authenticator secret in PostgreSQL."""

    connection = get_db_connection()

    if connection is None:
        raise Exception("Database connection failed")

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            UPDATE public.users
            SET mes_secret = %s
            WHERE id = %s
            """,
            (secret, user_id)
        )

        if cursor.rowcount != 1:
            connection.rollback()
            raise Exception("User not found")

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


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