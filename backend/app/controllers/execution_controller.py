from typing import Any, Callable, Dict, Optional, Tuple
from flask import jsonify, request
from app.services.execution_service import (
    ExecutionError,
    ExecutionService,
)


class ExecutionController:
    def __init__(self, service: Optional[ExecutionService] = None):
        self.service = service or ExecutionService()

    @staticmethod
    def _json_body() -> Dict[str, Any]:
        data = request.get_json(silent=True)
        return data if isinstance(data, dict) else {}

    def _handle(
        self, fn: Callable[[], Any], success_status: int = 200
    ) -> Tuple[Any, int]:
        try:
            result = fn()
            return jsonify(result), success_status
        except ExecutionError as exc:
            return jsonify({"detail": exc.message}), exc.status_code
        except Exception as exc:
            return jsonify({"detail": f"Execution error: {exc}"}), 500

    def get_available_work_orders(self):
        return self._handle(self.service.fetch_available_work_orders)

    def preview_automatic_execution(self):
        work_order = (request.args.get("work_order") or "").strip()
        if not work_order:
            return (
                jsonify({"detail": "Query parameter 'work_order' is required."}),
                400,
            )
        return self._handle(
            lambda: self.service.preview_automatic_execution(work_order)
        )

    def execute_automatic(self):
        payload = self._json_body()
        work_order = str(payload.get("work_order") or "").strip()
        if not work_order:
            return jsonify({"detail": "Field 'work_order' is required."}), 400
        return self._handle(
            lambda: self.service.execute_automatic(work_order), 200
        )

    def get_manual_batches(self):
        work_order = (request.args.get("work_order") or "").strip()
        if not work_order:
            return (
                jsonify({"detail": "Query parameter 'work_order' is required."}),
                400,
            )
        return self._handle(lambda: self.service.fetch_manual_batches(work_order))

    def get_manual_next_machine(self):
        work_order = (request.args.get("work_order") or "").strip()
        batch_id = (request.args.get("batch_id") or "").strip()
        if not work_order:
            return (
                jsonify({"detail": "Query parameter 'work_order' is required."}),
                400,
            )
        if not batch_id:
            return (
                jsonify({"detail": "Query parameter 'batch_id' is required."}),
                400,
            )
        return self._handle(
            lambda: self.service.fetch_manual_next_machine(work_order, batch_id)
        )

    def start_manual_machine(self):
        payload = self._json_body()
        return self._handle(
            lambda: self.service.start_manual_machine(payload), 200
        )

    def stop_manual_machine(self):
        payload = self._json_body()
        return self._handle(
            lambda: self.service.stop_manual_machine(payload), 200
        )