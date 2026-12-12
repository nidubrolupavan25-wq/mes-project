import threading
import time
from flask import Blueprint, Response, jsonify, request
from psycopg2.extras import RealDictCursor

from app.controllers.user_management_controller import (
    create_user_controller,
    delete_user_controller,
    get_all_users_controller,
    get_single_user_controller,
    update_user_controller,
)
from app.models.machine_model import get_db_connection
from app.services.user_management_service import UserServiceError

user_management_bp = Blueprint(
    "user_management", __name__, url_prefix="/api/users"
)

employees_bp = Blueprint(
    "employees_bp", __name__, url_prefix="/api"
)

_DEFAULT_EMPLOYEES = {
    "supervisor": ["Shiny", "Pranathi"],
    "operator": ["ravikumar"],
}

_CACHE_TTL_SECONDS = 300.0
_STALE_REFRESH_SECONDS = 15.0
_CACHE_LOCK = threading.Lock()
_REFRESH_IN_PROGRESS = False

_ALL_USERS_CACHE = {
    "updated_at": 0.0,
    "expires_at": 0.0,
    "data": None,
    "raw_json": None,
    "status": 200,
}
_SINGLE_USER_CACHE = {}


def _clear_cache():
    with _CACHE_LOCK:
        _ALL_USERS_CACHE["updated_at"] = 0.0
        _ALL_USERS_CACHE["expires_at"] = 0.0
        _ALL_USERS_CACHE["data"] = None
        _ALL_USERS_CACHE["raw_json"] = None
        _ALL_USERS_CACHE["status"] = 200
        _SINGLE_USER_CACHE.clear()


def _extract_users_list(body):
    if isinstance(body, list):
        return body
    if isinstance(body, dict):
        for key in ("users", "data", "items"):
            if isinstance(body.get(key), list):
                return body[key]
    return []


def _find_user_in_cached_list(clean_username):
    with _CACHE_LOCK:
        data = _ALL_USERS_CACHE.get("data")
    users = _extract_users_list(data)
    target = clean_username.lower()
    for item in users:
        if not isinstance(item, dict):
            continue
        uname = str(item.get("username") or item.get("user_name") or "").strip().lower()
        if uname == target:
            return {"user": item}
    return None


def _fetch_and_store_users(now):
    result = get_all_users_controller(force_refresh=True)
    if isinstance(result, tuple) and len(result) == 2:
        body, status = result
    else:
        body, status = result, 200

    raw_json = jsonify(body).get_data(as_text=True)
    if 200 <= status < 300:
        with _CACHE_LOCK:
            _ALL_USERS_CACHE["data"] = body
            _ALL_USERS_CACHE["raw_json"] = raw_json
            _ALL_USERS_CACHE["status"] = status
            _ALL_USERS_CACHE["updated_at"] = now
            _ALL_USERS_CACHE["expires_at"] = now + _CACHE_TTL_SECONDS
    return body, raw_json, status


def _trigger_background_refresh():
    global _REFRESH_IN_PROGRESS
    with _CACHE_LOCK:
        if _REFRESH_IN_PROGRESS:
            return
        _REFRESH_IN_PROGRESS = True

    def _worker():
        global _REFRESH_IN_PROGRESS
        try:
            _fetch_and_store_users(time.monotonic())
        except Exception:
            pass
        finally:
            with _CACHE_LOCK:
                _REFRESH_IN_PROGRESS = False

    threading.Thread(target=_worker, daemon=True).start()


def _json_response(payload, status=200, start_time=None):
    resp = jsonify(payload)
    resp.status_code = status
    if start_time is not None:
        elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)
        resp.headers["X-Response-Time-Ms"] = str(elapsed_ms)
        print(f"[user_management] {request.method} {request.path} -> {elapsed_ms} ms")
    return resp


def _cached_list_response(raw_json, status, start_time):
    resp = Response(raw_json, status=status, mimetype="application/json")
    if start_time is not None:
        elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)
        resp.headers["X-Response-Time-Ms"] = str(elapsed_ms)
        print(f"[user_management] {request.method} {request.path} -> {elapsed_ms} ms")
    return resp


def _query_employees_by_role(role: str):
    clean_role = (role or "").strip().lower()
    conn = None
    try:
        conn = get_db_connection()
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                """
                SELECT username, role
                FROM public.users
                WHERE LOWER(COALESCE(role, '')) LIKE %s
                ORDER BY username ASC
                """,
                (f"%{clean_role}%",),
            )
            rows = cur.fetchall()
            names = [
                str(r.get("username") or r.get("user_name") or "").strip()
                for r in rows
            ]
            names = [n for n in names if n]
            if names:
                return names
    except Exception:
        pass
    finally:
        if conn:
            conn.close()

    if clean_role in _DEFAULT_EMPLOYEES:
        return _DEFAULT_EMPLOYEES[clean_role]
    return ["Shiny", "Pranathi", "ravikumar"]


@employees_bp.route("/employees", methods=["GET"])
def get_employees():
    role = request.args.get("role", "")
    employees = _query_employees_by_role(role)
    return jsonify({"employees": employees, "data": employees}), 200


@user_management_bp.route("", methods=["GET"])
def get_users():
    start_time = time.perf_counter()
    try:
        now = time.monotonic()
        force_refresh = request.args.get("refresh") == "1"

        with _CACHE_LOCK:
            has_cache = (
                _ALL_USERS_CACHE["raw_json"] is not None
                and now < _ALL_USERS_CACHE["expires_at"]
            )
            cached_raw = _ALL_USERS_CACHE["raw_json"]
            cached_status = _ALL_USERS_CACHE["status"]
            is_stale = (now - _ALL_USERS_CACHE["updated_at"]) >= _STALE_REFRESH_SECONDS

        if not force_refresh and has_cache:
            if is_stale:
                _trigger_background_refresh()
            return _cached_list_response(cached_raw, cached_status, start_time)

        body, raw_json, status = _fetch_and_store_users(now)
        if 200 <= status < 300:
            return _cached_list_response(raw_json, status, start_time)
        return _json_response(body, status, start_time)
    except UserServiceError as exc:
        return _json_response({"error": exc.detail}, exc.status_code, start_time)
    except ValueError as exc:
        return _json_response({"error": str(exc)}, 400, start_time)
    except Exception as exc:
        return _json_response({"error": f"Failed to fetch users: {str(exc)}"}, 500, start_time)


@user_management_bp.route("/<string:username>", methods=["GET"])
def get_single_user(username):
    start_time = time.perf_counter()
    clean_username = (username or "").strip()
    if not clean_username:
        return _json_response({"error": "Username is required"}, 400, start_time)

    cache_key = clean_username.lower()
    now = time.monotonic()
    force_refresh = request.args.get("refresh") == "1"

    try:
        if not force_refresh:
            cached_from_list = _find_user_in_cached_list(clean_username)
            if cached_from_list is not None:
                return _json_response(cached_from_list, 200, start_time)

            with _CACHE_LOCK:
                cached = _SINGLE_USER_CACHE.get(cache_key)
            if cached and now < cached["expires_at"]:
                return _json_response(cached["data"], cached["status"], start_time)

        result = get_single_user_controller(clean_username)
        if isinstance(result, tuple) and len(result) == 2:
            body, status = result
        else:
            body, status = result, 200

        if 200 <= status < 300:
            with _CACHE_LOCK:
                _SINGLE_USER_CACHE[cache_key] = {
                    "data": body,
                    "status": status,
                    "expires_at": now + _CACHE_TTL_SECONDS,
                }

        return _json_response(body, status, start_time)
    except UserServiceError as exc:
        return _json_response({"error": exc.detail}, exc.status_code, start_time)
    except ValueError as exc:
        return _json_response({"error": str(exc)}, 400, start_time)
    except Exception as exc:
        return _json_response({"error": f"Failed to fetch user: {str(exc)}"}, 500, start_time)


@user_management_bp.route("", methods=["POST"])
def create_user():
    start_time = time.perf_counter()
    data = request.get_json(silent=True) or {}
    try:
        result = create_user_controller(data)
        _clear_cache()
        body, status = (
            result
            if (isinstance(result, tuple) and len(result) == 2)
            else (result, 201)
        )
        return _json_response(body, status, start_time)
    except UserServiceError as exc:
        return _json_response({"error": exc.detail}, exc.status_code, start_time)
    except ValueError as exc:
        return _json_response({"error": str(exc)}, 400, start_time)
    except Exception as exc:
        return _json_response({"error": f"Failed to create user: {str(exc)}"}, 500, start_time)


@user_management_bp.route("/<string:username>", methods=["PUT"])
def update_user(username):
    start_time = time.perf_counter()
    clean_username = (username or "").strip()
    if not clean_username:
        return _json_response({"error": "Username is required"}, 400, start_time)

    data = request.get_json(silent=True) or {}
    try:
        result = update_user_controller(clean_username, data)
        _clear_cache()
        body, status = (
            result
            if (isinstance(result, tuple) and len(result) == 2)
            else (result, 200)
        )
        return _json_response(body, status, start_time)
    except UserServiceError as exc:
        return _json_response({"error": exc.detail}, exc.status_code, start_time)
    except ValueError as exc:
        return _json_response({"error": str(exc)}, 400, start_time)
    except Exception as exc:
        return _json_response({"error": f"Failed to update user: {str(exc)}"}, 500, start_time)


@user_management_bp.route("/<string:username>", methods=["DELETE"])
def delete_user(username):
    start_time = time.perf_counter()
    clean_username = (username or "").strip()
    if not clean_username:
        return _json_response({"error": "Username is required"}, 400, start_time)

    try:
        result = delete_user_controller(clean_username)
        _clear_cache()
        body, status = (
            result
            if (isinstance(result, tuple) and len(result) == 2)
            else (result, 200)
        )
        return _json_response(body, status, start_time)
    except UserServiceError as exc:
        return _json_response({"error": exc.detail}, exc.status_code, start_time)
    except ValueError as exc:
        return _json_response({"error": str(exc)}, 400, start_time)
    except Exception as exc:
        return _json_response({"error": f"Failed to delete user: {str(exc)}"}, 500, start_time)