from flask import Blueprint
from app.controllers.machine_controller import MachineController

machine_bp = Blueprint("machine_bp", __name__, url_prefix="/api/machines")

machine_bp.add_url_rule("", view_func=MachineController.list_machines, methods=["GET"])
machine_bp.add_url_rule("/", view_func=MachineController.list_machines, methods=["GET"])
machine_bp.add_url_rule("", view_func=MachineController.create_machine, methods=["POST"])
machine_bp.add_url_rule("/", view_func=MachineController.create_machine, methods=["POST"])
machine_bp.add_url_rule(
    "/<int:machine_id>", view_func=MachineController.get_machine, methods=["GET"]
)
machine_bp.add_url_rule(
    "/<int:machine_id>", view_func=MachineController.update_machine, methods=["PUT", "PATCH"]
)
machine_bp.add_url_rule(
    "/<int:machine_id>", view_func=MachineController.delete_machine, methods=["DELETE"]
)