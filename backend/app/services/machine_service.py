import psycopg2
from app.models.machine_model import (
    get_all_machines,
    get_machine_by_id,
    create_machine,
    update_machine,
    delete_machine,
)


class MachineServiceError(Exception):
    def __init__(self, message, status_code=400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class MachineService:
    @staticmethod
    def _validate_payload(data, is_update=False):
        if not isinstance(data, dict):
            raise MachineServiceError("Invalid request payload.", 400)

        name = (data.get("name") or data.get("machine_name") or "").strip()
        functionality = (
            data.get("functionality") or data.get("machine_type") or ""
        ).strip()
        raw_capacity = data.get("capacity")

        if not is_update or "name" in data or "machine_name" in data:
            if not name:
                raise MachineServiceError("Machine name is required.", 400)

        if not is_update or "functionality" in data or "machine_type" in data:
            if not functionality:
                raise MachineServiceError("Functionality is required.", 400)

        capacity = None
        if not is_update or "capacity" in data:
            try:
                capacity = int(raw_capacity)
            except (TypeError, ValueError):
                raise MachineServiceError("Capacity must be a valid integer.", 400)
            if capacity < 1:
                raise MachineServiceError("Capacity must be at least 1.", 400)

        return {
            "name": name,
            "functionality": functionality,
            "capacity": capacity,
        }

    @staticmethod
    def get_all_machines():
        return get_all_machines()

    @staticmethod
    def get_machine_by_id(machine_id):
        machine = get_machine_by_id(machine_id)
        if not machine:
            raise MachineServiceError("Machine not found.", 404)
        return machine

    @staticmethod
    def create_machine(data):
        cleaned = MachineService._validate_payload(data, is_update=False)
        try:
            return create_machine(cleaned)
        except psycopg2.IntegrityError:
            raise MachineServiceError("A machine with this name already exists.", 409)

    @staticmethod
    def update_machine(machine_id, data):
        cleaned = MachineService._validate_payload(data, is_update=True)
        existing = get_machine_by_id(machine_id)
        if not existing:
            raise MachineServiceError("Machine not found.", 404)

        merged = {
            "name": cleaned["name"] or existing["name"],
            "functionality": cleaned["functionality"] or existing["functionality"],
            "capacity": (
                cleaned["capacity"]
                if cleaned["capacity"] is not None
                else existing["capacity"]
            ),
        }

        try:
            updated = update_machine(machine_id, merged)
            if not updated:
                raise MachineServiceError("Machine not found.", 404)
            return updated
        except psycopg2.IntegrityError:
            raise MachineServiceError("A machine with this name already exists.", 409)

    @staticmethod
    def delete_machine(machine_id):
        deleted = delete_machine(machine_id)
        if not deleted:
            raise MachineServiceError("Machine not found.", 404)
        return {"message": "Machine deleted successfully.", "id": machine_id}