from datetime import date, time
from decimal import Decimal
import psycopg2
from app.models.shift_model import (
    get_all_shifts,
    get_shift_by_id,
    create_shift,
    update_shift,
    delete_shift,
    create_shift_assignment,
)


class ShiftServiceError(Exception):
    def __init__(self, message, status_code=400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _serialize_row(row):
    if not row:
        return row
    out = {}
    for k, v in row.items():
        if isinstance(v, (time, date)):
            out[k] = v.isoformat()
        elif isinstance(v, Decimal):
            out[k] = float(v)
        else:
            out[k] = v
    return out


def _calculate_duration(start_str, end_str):
    sh, sm = [int(x) for x in str(start_str)[:5].split(":")]
    eh, em = [int(x) for x in str(end_str)[:5].split(":")]
    start_mins = sh * 60 + sm
    end_mins = eh * 60 + em
    if end_mins <= start_mins:
        end_mins += 24 * 60
    return round((end_mins - start_mins) / 60.0, 2)


class ShiftService:
    @staticmethod
    def get_all_shifts():
        return [_serialize_row(r) for r in get_all_shifts()]

    @staticmethod
    def get_shift_by_id(shift_id):
        row = get_shift_by_id(shift_id)
        if not row:
            raise ShiftServiceError("Shift not found.", 404)
        return _serialize_row(row)

    @staticmethod
    def create_shift(data):
        if not isinstance(data, dict):
            raise ShiftServiceError("Invalid request payload.", 400)

        shift_name = (data.get("shift_name") or "").strip()
        start_time = (data.get("start_time") or "").strip()
        end_time = (data.get("end_time") or "").strip()
        supervisor = (data.get("supervisor") or "").strip()

        if not shift_name or not start_time or not end_time or not supervisor:
            raise ShiftServiceError(
                "Shift name, start time, end time, and supervisor are required.",
                400,
            )

        duration_hours = data.get("duration_hours")
        if duration_hours is None or duration_hours == "":
            duration_hours = _calculate_duration(start_time, end_time)
        else:
            duration_hours = float(duration_hours)

        try:
            created = create_shift({
                "shift_name": shift_name,
                "start_time": start_time,
                "end_time": end_time,
                "duration_hours": duration_hours,
                "supervisor": supervisor,
            })
            return _serialize_row(created)
        except psycopg2.IntegrityError:
            raise ShiftServiceError("A shift with this name already exists.", 409)

    @staticmethod
    def update_shift(shift_id, data):
        if not isinstance(data, dict):
            raise ShiftServiceError("Invalid request payload.", 400)

        existing = get_shift_by_id(shift_id)
        if not existing:
            raise ShiftServiceError("Shift not found.", 404)

        shift_name = (data.get("shift_name") or existing["shift_name"] or "").strip()
        start_time = (
            data.get("start_time") or str(existing["start_time"])[:5]
        ).strip()
        end_time = (
            data.get("end_time") or str(existing["end_time"])[:5]
        ).strip()
        supervisor = (data.get("supervisor") or existing["supervisor"] or "").strip()

        duration_hours = _calculate_duration(start_time, end_time)

        try:
            updated = update_shift(shift_id, {
                "shift_name": shift_name,
                "start_time": start_time,
                "end_time": end_time,
                "duration_hours": duration_hours,
                "supervisor": supervisor,
            })
            if not updated:
                raise ShiftServiceError("Shift not found.", 404)
            return _serialize_row(updated)
        except psycopg2.IntegrityError:
            raise ShiftServiceError("A shift with this name already exists.", 409)

    @staticmethod
    def delete_shift(shift_id):
        deleted = delete_shift(shift_id)
        if not deleted:
            raise ShiftServiceError("Shift not found.", 404)
        return {"message": "Shift deleted successfully.", "id": shift_id}

    @staticmethod
    def assign_shift(data):
        if not isinstance(data, dict):
            raise ShiftServiceError("Invalid request payload.", 400)

        shift_name = (data.get("shift_name") or "").strip()
        if not shift_name and data.get("shift_id") is not None:
            shift_row = get_shift_by_id(int(data["shift_id"]))
            if shift_row:
                shift_name = shift_row["shift_name"]

        employee = (data.get("employee") or data.get("employee_name") or "").strip()
        assignment_date = (data.get("assignment_date") or "").strip()
        machine = (data.get("machine") or data.get("machine_name") or "").strip() or None

        if not shift_name or not employee or not assignment_date:
            raise ShiftServiceError(
                "Shift, employee, and assignment date are required.",
                400,
            )

        created = create_shift_assignment({
            "shift_name": shift_name,
            "employee": employee,
            "assignment_date": assignment_date,
            "machine": machine,
        })
        return _serialize_row(created)