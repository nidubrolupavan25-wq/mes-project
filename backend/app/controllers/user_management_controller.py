import threading
import time
from typing import Any, Dict, List, Optional, Tuple

from app.services.user_management_service import (
    UserServiceError,
    create_new_user,
    delete_user_by_username,
    get_user_by_username,
    list_users,
    update_existing_user,
)

_ACCESS_LEVEL_KEYS = ("access_level", "accessLevel", "role", "user_role")
_CONFIRM_PASSWORD_KEYS = ("confirm_password", "confirmPassword", "confirm_pwd")
_ALLOWED_ACCESS_LEVELS = ("manager", "supervisor", "operator")

_CACHE_TTL_SECONDS = 3.0
_CACHE_LOCK = threading.Lock()
_users_list_cache: Tuple[float, Optional[List[Any]]] = (0.0, None)


def _invalidate_users_cache() -> None:
    global _users_list_cache
    with _CACHE_LOCK:
        _users_list_cache = (0.0, None)


def _trim_fields(user_data: Dict[str, Any]) -> None:
    for key in ("username", "email", "employee_name", "employeeName"):
        if key in user_data and isinstance(user_data.get(key), str):
            user_data[key] = user_data[key].strip()


def _validate_phone(user_data: Dict[str, Any]) -> None:
    if "phone" not in user_data:
        return
    phone = user_data.get("phone")
    if phone is None:
        return
    phone_str = str(phone).strip()
    if phone_str == "":
        user_data["phone"] = None
        return
    if not phone_str.isdigit():
        raise UserServiceError("Phone number must contain digits only", status_code=400)
    user_data["phone"] = phone_str


def _normalize_access_level(user_data: Dict[str, Any]) -> None:
    for key in _ACCESS_LEVEL_KEYS:
        if key in user_data and user_data.get(key) is not None:
            raw_val = str(user_data.get(key)).strip()
            if not raw_val:
                continue
            normalized = raw_val.lower()
            if normalized not in _ALLOWED_ACCESS_LEVELS:
                raise UserServiceError(
                    "Invalid access level. Allowed values: manager, supervisor, operator",
                    status_code=400,
                )
            user_data["access_level"] = normalized
            if key != "access_level":
                user_data[key] = normalized


def _get_confirm_password(user_data: Dict[str, Any]):
    for key in _CONFIRM_PASSWORD_KEYS:
        if key in user_data and user_data.get(key) is not None:
            val = str(user_data.get(key))
            if val.strip() != "":
                return val
    return None


def _handle_create_password(user_data: Dict[str, Any]) -> None:
    pwd = user_data.get("password")
    if pwd is None or str(pwd).strip() == "":
        raise UserServiceError("Password is required", status_code=400)
    pwd_str = str(pwd)
    confirm_pwd = _get_confirm_password(user_data)
    if confirm_pwd is not None and pwd_str != confirm_pwd:
        raise UserServiceError(
            "Password and Confirm Password do not match", status_code=400
        )
    user_data["password"] = pwd_str
    if confirm_pwd is not None and "confirm_password" not in user_data:
        user_data["confirm_password"] = confirm_pwd


def _handle_update_password(user_data: Dict[str, Any]) -> None:
    pwd = user_data.get("password")
    if pwd is None or str(pwd).strip() == "":
        user_data.pop("password", None)
        for key in _CONFIRM_PASSWORD_KEYS:
            if key in user_data and (
                user_data.get(key) is None or str(user_data.get(key)).strip() == ""
            ):
                user_data.pop(key, None)
        return

    pwd_str = str(pwd)
    confirm_pwd = _get_confirm_password(user_data)
    if confirm_pwd is not None and pwd_str != confirm_pwd:
        raise UserServiceError(
            "Password and Confirm Password do not match", status_code=400
        )
    user_data["password"] = pwd_str


def get_all_users_controller(force_refresh: bool = False):
    global _users_list_cache
    now = time.monotonic()
    with _CACHE_LOCK:
        cached_at, cached_data = _users_list_cache
        if (
            not force_refresh
            and cached_data is not None
            and (now - cached_at) < _CACHE_TTL_SECONDS
        ):
            return cached_data

    users = list_users()
    with _CACHE_LOCK:
        _users_list_cache = (time.monotonic(), users)
    return users


def get_single_user_controller(username: str):
    return get_user_by_username(username)


def create_user_controller(user_data: Dict[str, Any]):
    if not isinstance(user_data, dict):
        raise UserServiceError("Invalid JSON payload", status_code=400)
    data = dict(user_data)
    _trim_fields(data)
    _validate_phone(data)
    _normalize_access_level(data)
    _handle_create_password(data)
    result = create_new_user(data)
    _invalidate_users_cache()
    return result


def update_user_controller(username: str, user_data: Dict[str, Any]):
    if not isinstance(user_data, dict):
        raise UserServiceError("Invalid JSON payload", status_code=400)
    data = dict(user_data)
    _trim_fields(data)
    _validate_phone(data)
    _normalize_access_level(data)
    _handle_update_password(data)
    result = update_existing_user(username, data)
    _invalidate_users_cache()
    return result


def delete_user_controller(username: str):
    result = delete_user_by_username(username)
    _invalidate_users_cache()
    return result