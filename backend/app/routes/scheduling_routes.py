
from flask import Blueprint

from app.controllers import scheduling_controller as controller


scheduling_bp = Blueprint(
    "scheduling",
    __name__,
    url_prefix="/api/scheduling"
)


# WORK ORDERS

scheduling_bp.route(
    "/work-orders",
    methods=["GET"]
)(controller.get_work_orders)


scheduling_bp.route(
    "/work-orders/<path:work_order>",
    methods=["GET"]
)(controller.get_work_order_details)


# NEXT UNSCHEDULED BATCH

scheduling_bp.route(
    "/work-orders/<path:work_order>/next-batch",
    methods=["GET"]
)(controller.get_next_batch)


# SHIFTS

scheduling_bp.route(
    "/shifts",
    methods=["GET"]
)(controller.get_shifts)


# PREVIOUS END TIME

scheduling_bp.route(
    "/previous-end-time",
    methods=["GET"]
)(controller.get_previous_end_time)


# MACHINE AND OPERATOR DETAILS

scheduling_bp.route(
    "/batches/<path:batch_id>/machines",
    methods=["GET"]
)(controller.get_machines)


# CREATE SCHEDULE

scheduling_bp.route(
    "/schedule",
    methods=["POST"]
)(controller.create_schedule)


# DISPLAY SCHEDULED WORK ORDERS

scheduling_bp.route(
    "/scheduled",
    methods=["GET"]
)(controller.get_scheduled_work_orders)


# SCHEDULED WORK ORDER DROPDOWN

scheduling_bp.route(
    "/scheduled/work-orders",
    methods=["GET"]
)(controller.get_scheduled_work_order_ids)


# SCHEDULED SPECIFICATIONS

scheduling_bp.route(
    "/scheduled/<batch_id>/<path:machine_name>",
    methods=["GET"]
)(controller.get_scheduled_specification)
