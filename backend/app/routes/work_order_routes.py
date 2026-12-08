from flask import Blueprint

from app.controllers.work_order_controller import (
    get_work_order_products,
    get_work_orders,
    get_work_order_by_id,
    create_work_order_api,
    update_work_order_api,
    delete_work_order_api
)

work_order_bp = Blueprint(
    "work_order",
    __name__,
    url_prefix="/api/work-orders"
)


# Products dropdown - keep this before dynamic work_order route
work_order_bp.route(
    "/products",
    methods=["GET"]
)(get_work_order_products)


# Display all work orders
work_order_bp.route(
    "",
    methods=["GET"]
)(get_work_orders)


# Create work order
work_order_bp.route(
    "",
    methods=["POST"]
)(create_work_order_api)


# Get one work order
work_order_bp.route(
    "/<string:work_order>",
    methods=["GET"]
)(get_work_order_by_id)


# Update work order
work_order_bp.route(
    "/<string:work_order>",
    methods=["PUT"]
)(update_work_order_api)


# Delete work order
work_order_bp.route(
    "/<string:work_order>",
    methods=["DELETE"]
)(delete_work_order_api)