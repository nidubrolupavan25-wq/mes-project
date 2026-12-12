import traceback
from flask import jsonify, request
from app.services.machine_service import MachineService, MachineServiceError


class MachineController:
    @staticmethod
    def list_machines():
        try:
            machines = MachineService.get_all_machines()
            return jsonify(machines), 200
        except MachineServiceError as exc:
            return jsonify({"detail": exc.message, "message": exc.message}), exc.status_code
        except Exception as exc:
            traceback.print_exc()
            return jsonify({"detail": f"Failed to fetch machines: {exc}", "message": str(exc)}), 500

    @staticmethod
    def get_machine(machine_id):
        try:
            machine = MachineService.get_machine_by_id(machine_id)
            return jsonify(machine), 200
        except MachineServiceError as exc:
            return jsonify({"detail": exc.message, "message": exc.message}), exc.status_code
        except Exception as exc:
            traceback.print_exc()
            return jsonify({"detail": f"Failed to fetch machine: {exc}", "message": str(exc)}), 500

    @staticmethod
    def create_machine():
        try:
            payload = request.get_json(silent=True) or {}
            created = MachineService.create_machine(payload)
            return jsonify(created), 201
        except MachineServiceError as exc:
            return jsonify({"detail": exc.message, "message": exc.message}), exc.status_code
        except Exception as exc:
            traceback.print_exc()
            return jsonify({"detail": f"Failed to create machine: {exc}", "message": str(exc)}), 500

    @staticmethod
    def update_machine(machine_id):
        try:
            payload = request.get_json(silent=True) or {}
            updated = MachineService.update_machine(machine_id, payload)
            return jsonify(updated), 200
        except MachineServiceError as exc:
            return jsonify({"detail": exc.message, "message": exc.message}), exc.status_code
        except Exception as exc:
            traceback.print_exc()
            return jsonify({"detail": f"Failed to update machine: {exc}", "message": str(exc)}), 500

    @staticmethod
    def delete_machine(machine_id):
        try:
            result = MachineService.delete_machine(machine_id)
            return jsonify(result), 200
        except MachineServiceError as exc:
            return jsonify({"detail": exc.message, "message": exc.message}), exc.status_code
        except Exception as exc:
            traceback.print_exc()
            return jsonify({"detail": f"Failed to delete machine: {exc}", "message": str(exc)}), 500