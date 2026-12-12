from typing import Any, Dict, List, Optional

import bcrypt

from app.models.user_management_model import UserManagementModel

user_model = UserManagementModel()


class UserServiceError(Exception):
    def __init__(self, detail: str, status_code: int = 400):
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


def _clean_optional_str(value: Any) -> Optional[str]:
    if value is None:
        return None
    text = str(value).strip()
    return text if text != "" else None


def _hash_password(plain_password: str) -> str:
    hashed = bcrypt.hashpw(
        plain_password.encode("utf-8"),
        bcrypt.gensalt(),
    )
    return hashed.decode("utf-8")


def resolve_password(
    password: Optional[str],
    confirm_password: Optional[str],
    default_if_empty: Optional[str] = None,
) -> Optional[str]:
    pwd = password.strip() if password else ""
    confirm_pwd = confirm_password.strip() if confirm_password else ""

    if not pwd and not confirm_pwd:
        if not default_if_empty:
            return None
        return _hash_password(default_if_empty)

    if not pwd:
        raise UserServiceError("Password is required", status_code=400)

    if not confirm_pwd:
        raise UserServiceError("Confirm Password is required", status_code=400)

    if pwd != confirm_pwd:
        raise UserServiceError(
            "Password and Confirm Password do not match",
            status_code=400,
        )

    return _hash_password(pwd)


def list_users() -> List[Dict[str, Any]]:
    user_model.ensure_table()
    return user_model.fetch_all_users()


def get_user_by_username(username: str) -> Dict[str, Any]:
    user_model.ensure_table()
    user = user_model.fetch_user_by_username(username)
    if user is None:
        raise UserServiceError("User not found", status_code=404)
    return user


def create_new_user(payload: Dict[str, Any]) -> Dict[str, Any]:
    if not isinstance(payload, dict):
        raise UserServiceError("Invalid JSON payload", status_code=400)

    username = _clean_optional_str(payload.get("username"))
    email = _clean_optional_str(payload.get("email"))
    phone = _clean_optional_str(payload.get("phone"))
    access_level = _clean_optional_str(payload.get("access_level"))

    if not username:
        raise UserServiceError("Username is required", status_code=400)
    if not access_level:
        raise UserServiceError("Access level is required", status_code=400)

    user_model.ensure_table()
    if user_model.user_exists(username):
        raise UserServiceError("Username already exists", status_code=400)

    password_value = resolve_password(
        password=_clean_optional_str(payload.get("password")),
        confirm_password=_clean_optional_str(payload.get("confirm_password")),
        default_if_empty="ChangeMe@123",
    )

    return user_model.insert_user(
        username=username,
        email=email,
        phone=phone,
        access_level=access_level,
        password=password_value,
    )


def update_existing_user(username: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    if not isinstance(payload, dict):
        raise UserServiceError("Invalid JSON payload", status_code=400)

    email = _clean_optional_str(payload.get("email"))
    phone = _clean_optional_str(payload.get("phone"))
    access_level = _clean_optional_str(payload.get("access_level"))

    if not access_level:
        raise UserServiceError("Access level is required", status_code=400)

    user_model.ensure_table()
    existing = user_model.fetch_user_by_username(username)
    if existing is None:
        raise UserServiceError("User not found", status_code=404)

    new_password = resolve_password(
        password=_clean_optional_str(payload.get("password")),
        confirm_password=_clean_optional_str(payload.get("confirm_password")),
        default_if_empty=None,
    )

    updated = user_model.update_user_by_username(
        username=username,
        email=email,
        phone=phone,
        access_level=access_level,
        password=new_password,
    )
    if updated is None:
        raise UserServiceError("User not found", status_code=404)
    return updated


def delete_user_by_username(username: str) -> Dict[str, str]:
    user_model.ensure_table()
    deleted = user_model.delete_user_by_username(username)
    if not deleted:
        raise UserServiceError("User not found", status_code=404)
    return {"message": "User deleted successfully"}