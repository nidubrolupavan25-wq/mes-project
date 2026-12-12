from flask import jsonify, request
from app.services.shift_service import ShiftService, ShiftServiceError


class ShiftController:
    @staticmethod
    def list_shifts():
        try:
            return jsonify(ShiftService.get_all_shifts()), 200
        except ShiftServiceError as exc:
            return jsonify({"detail": exc.message}), exc.status_code
        except Exception:
            return jsonify({"detail": "Failed to fetch shifts."}), 500

    @staticmethod
    def create_shift():
        try:
            payload = request.get_json(silent=True) or {}
            created = ShiftService.create_shift(payload)
            return jsonify(created), 201
        except ShiftServiceError as exc:
            return jsonify({"detail": exc.message}), exc.status_code
        except Exception:
            return jsonify({"detail": "Failed to create shift."}), 500

    @staticmethod
    def update_shift(shift_id):
        try:
            payload = request.get_json(silent=True) or {}
            updated = ShiftService.update_shift(shift_id, payload)
            return jsonify(updated), 200
        except ShiftServiceError as exc:
            return jsonify({"detail": exc.message}), exc.status_code
        except Exception:
            return jsonify({"detail": "Failed to update shift."}), 500

    @staticmethod
    def delete_shift(shift_id):
        try:
            result = ShiftService.delete_shift(shift_id)
            return jsonify(result), 200
        except ShiftServiceError as exc:
            return jsonify({"detail": exc.message}), exc.status_code
        except Exception:
            return jsonify({"detail": "Failed to delete shift."}), 500

    @staticmethod
    def assign_shift():
        try:
            payload = request.get_json(silent=True) or {}
            assigned = ShiftService.assign_shift(payload)
            return jsonify(assigned), 201
        except ShiftServiceError as exc:
            return jsonify({"detail": exc.message}), exc.status_code
        except Exception:
            return jsonify({"detail": "Failed to assign shift."}), 500