from flask import Blueprint
from app.controllers.execution_controller import ExecutionController

execution_bp = Blueprint(
    "execution",
    __name__,
    url_prefix="/api/execution",
)

controller = ExecutionController()


@execution_bp.get("/work-orders")
def get_available_work_orders():
    return controller.get_available_work_orders()


@execution_bp.get("/auto/preview")
def preview_automatic_execution():
    return controller.preview_automatic_execution()


@execution_bp.post("/auto/execute")
def execute_automatic():
    return controller.execute_automatic()


@execution_bp.get("/manual/batches")
def get_manual_batches():
    return controller.get_manual_batches()


@execution_bp.get("/manual/next-machine")
def get_manual_next_machine():
    return controller.get_manual_next_machine()


@execution_bp.post("/manual/start")
def start_manual_machine():
    return controller.start_manual_machine()


@execution_bp.post("/manual/stop")
def stop_manual_machine():
    return controller.stop_manual_machine()


def register_execution_routes(app):
    app.register_blueprint(execution_bp)