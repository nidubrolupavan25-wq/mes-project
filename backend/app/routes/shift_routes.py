from flask import Blueprint
from app.controllers.shift_controller import ShiftController

shift_bp = Blueprint("shift_bp", __name__, url_prefix="/api/shifts")

shift_bp.add_url_rule("", view_func=ShiftController.list_shifts, methods=["GET"])
shift_bp.add_url_rule("/", view_func=ShiftController.list_shifts, methods=["GET"])
shift_bp.add_url_rule("", view_func=ShiftController.create_shift, methods=["POST"])
shift_bp.add_url_rule("/", view_func=ShiftController.create_shift, methods=["POST"])
shift_bp.add_url_rule(
    "/<int:shift_id>", view_func=ShiftController.update_shift, methods=["PUT", "PATCH"]
)
shift_bp.add_url_rule(
    "/<int:shift_id>", view_func=ShiftController.delete_shift, methods=["DELETE"]
)
shift_bp.add_url_rule("/assign", view_func=ShiftController.assign_shift, methods=["POST"])