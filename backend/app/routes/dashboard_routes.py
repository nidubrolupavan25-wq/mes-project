from flask import Blueprint, jsonify, session
from app.controllers.dashboard_controller import get_dashboard_summary

dashboard_bp = Blueprint("dashboard_bp", __name__, url_prefix="/api/dashboard")


@dashboard_bp.route("/summary", methods=["GET"])
def dashboard_summary():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "message": "Unauthorized"}), 401

    payload, status_code = get_dashboard_summary(user_id)
    return jsonify(payload), status_code