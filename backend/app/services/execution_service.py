from datetime import datetime
from typing import Any, Dict, Optional
from app.models.execution_model import ExecutionModel


class ExecutionError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _to_str(val: Any) -> Optional[str]:
    return None if val is None else str(val)


def _parse_dt(value: Optional[str]) -> Optional[datetime]:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    text = str(value).strip()
    if not text or text.lower() in {"none", "null", "nan", "-"}:
        return None
    for fmt in (
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%d %H:%M",
        "%Y-%m-%dT%H:%M:%S",
        "%Y-%m-%dT%H:%M",
        "%d-%m-%Y %H:%M:%S",
        "%d-%m-%Y %H:%M",
        "%d/%m/%Y %H:%M:%S",
        "%d/%m/%Y %H:%M",
    ):
        try:
            return datetime.strptime(text, fmt)
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(text)
    except ValueError:
        return None


def _is_past_start(start_time_str: Optional[str]) -> bool:
    parsed = _parse_dt(start_time_str)
    if not parsed:
        return False
    return parsed < datetime.now()


class ExecutionService:
    def __init__(self, model: Optional[ExecutionModel] = None):
        self.model = model or ExecutionModel()

    def fetch_available_work_orders(self) -> Dict[str, Any]:
        return {"work_orders": self.model.fetch_available_work_orders()}

    def preview_automatic_execution(self, work_order: str) -> Dict[str, Any]:
        wo = work_order.strip()

        running_manual = self.model.find_running_manual(wo)
        if running_manual:
            return {
                "work_order": wo,
                "has_batches": False,
                "can_execute": False,
                "manual_in_progress": True,
                "reason": (
                    f"Manual execution is currently running on machine "
                    f"{running_manual.get('machine_name')} for batch "
                    f"{running_manual.get('batch_id')}."
                ),
                "batches": [],
            }

        rows = self.model.fetch_scheduled_rows_for_wo(wo)
        if not rows:
            return {
                "work_order": wo,
                "has_batches": False,
                "can_execute": False,
                "manual_in_progress": False,
                "reason": "No scheduled batches found for this work order.",
                "batches": [],
            }

        batches_preview = []
        any_past = False
        for r in rows:
            start_str = _to_str(r.get("start_time"))
            end_str = _to_str(r.get("end_time"))
            if _is_past_start(start_str):
                any_past = True
            batches_preview.append(
                {
                    "batch_id": str(r.get("batch_id")),
                    "machine_name": str(r.get("machine_name") or ""),
                    "start_time": start_str,
                    "end_time": end_str,
                    "operator": _to_str(r.get("operator")),
                    "batch_quantity": r.get("batch_quantity"),
                    "product_name": _to_str(r.get("product_name")),
                }
            )

        if any_past:
            return {
                "work_order": wo,
                "has_batches": True,
                "can_execute": False,
                "manual_in_progress": False,
                "reason": "One or more scheduled start times are in the past.",
                "batches": batches_preview,
            }

        return {
            "work_order": wo,
            "has_batches": True,
            "can_execute": True,
            "manual_in_progress": False,
            "reason": None,
            "batches": batches_preview,
        }

    def execute_automatic(self, work_order: str) -> Dict[str, Any]:
        wo = work_order.strip()
        if not wo:
            raise ExecutionError("Work order is required.", 400)

        running_manual = self.model.find_running_manual(wo)
        if running_manual:
            raise ExecutionError(
                "Manual execution is currently in progress for this work order.",
                400,
            )

        rows = self.model.fetch_scheduled_rows_for_wo(wo)
        if not rows:
            raise ExecutionError("No batches found for work order.", 404)

        for r in rows:
            if _is_past_start(_to_str(r.get("start_time"))):
                raise ExecutionError(
                    "Cannot execute automatically because start time is in the past.",
                    400,
                )

        executed_batches, total_serials = self.model.execute_automatic_tx(wo, rows)
        return {
            "work_order": wo,
            "message": "Automatic execution completed successfully.",
            "executed_batches": executed_batches,
            "generated_serials": total_serials,
        }

    def fetch_manual_batches(self, work_order: str) -> Dict[str, Any]:
        wo = work_order.strip()
        return {"work_order": wo, "batches": self.model.fetch_manual_batches(wo)}

    def fetch_manual_next_machine(
        self, work_order: str, batch_id: str
    ) -> Dict[str, Any]:
        return self.model.fetch_manual_next_machine(
            work_order.strip(), batch_id.strip()
        )

    def start_manual_machine(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        wo = str(payload.get("work_order") or "").strip()
        b_id = str(payload.get("batch_id") or "").strip()
        m_name = str(payload.get("machine_name") or "").strip()
        if not wo or not b_id or not m_name:
            raise ExecutionError(
                "work_order, batch_id, and machine_name are required.", 400
            )

        result = self.model.start_manual_machine_tx(
            work_order=wo,
            batch_id=b_id,
            machine_name=m_name,
            operator=payload.get("operator"),
            timer=payload.get("timer"),
        )
        if not result:
            raise ExecutionError("Scheduled machine row not found.", 404)
        return result

    def stop_manual_machine(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        wo = str(payload.get("work_order") or "").strip()
        b_id = str(payload.get("batch_id") or "").strip()
        m_name = str(payload.get("machine_name") or "").strip()
        if not wo or not b_id or not m_name:
            raise ExecutionError(
                "work_order, batch_id, and machine_name are required.", 400
            )

        return self.model.stop_manual_machine_tx(
            work_order=wo,
            batch_id=b_id,
            machine_name=m_name,
        )