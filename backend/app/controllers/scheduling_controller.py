from flask import jsonify, request

from app.services import scheduling_service as service


def handle_error(error):
    status_code = 400 if isinstance(error, ValueError) else 500
    return jsonify({"success": False, "message": str(error)}), status_code


def get_work_orders():
    try:
        return jsonify({"success": True, "data": service.get_work_orders()})
    except Exception as error:
        return handle_error(error)


def get_work_order_details(work_order):
    try:
        return jsonify({"success": True, "data": service.get_work_order_details(work_order)})
    except Exception as error:
        return handle_error(error)


def get_shifts():
    try:
        return jsonify({"success": True, "data": service.get_shifts()})
    except Exception as error:
        return handle_error(error)


def get_next_batch(work_order):
    try:
        return jsonify({"success": True, "data": service.get_next_batch(work_order)})
    except Exception as error:
        return handle_error(error)


def get_previous_end_time():
    try:
        return jsonify({"success": True, "data": service.get_previous_end_time()})
    except Exception as error:
        return handle_error(error)


def get_machines(batch_id):
    try:
        shift_name = request.args.get("shift_name", "").strip()
        start_time = request.args.get("start_time", "").strip()
        if not shift_name or not start_time:
            raise ValueError("Shift and start time are required")
        data = service.get_machines(batch_id, shift_name, start_time)
        return jsonify({"success": True, "data": data})
    except Exception as error:
        return handle_error(error)


def create_schedule():
    try:
        payload = request.get_json(silent=True) or {}
        data = service.create_schedule(payload)
        return jsonify({"success": True, "data": data}), 201
    except Exception as error:
        return handle_error(error)


def get_scheduled_work_orders():
    try:
        work_order = request.args.get("work_order")
        data = service.get_scheduled_work_orders(work_order)
        return jsonify({"success": True, "data": data})
    except Exception as error:
        return handle_error(error)


def get_scheduled_work_order_ids():
    try:
        return jsonify({"success": True, "data": service.get_scheduled_work_order_ids()})
    except Exception as error:
        return handle_error(error)


def get_scheduled_specification(batch_id, machine_name):
    try:
        data = service.get_scheduled_specification(batch_id, machine_name)
        return jsonify({"success": True, "data": data})
    except Exception as error:
        return handle_error(error)


def delete_scheduled_batch(batch_id):
    try:
        work_order = request.args.get("work_order")
        data = service.delete_scheduled_batch(batch_id, work_order)
        return jsonify({"success": True, "data": data})
    except Exception as error:
        return handle_error(error)
