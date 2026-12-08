
from flask import Blueprint

from app.controllers.work_order_controller import (
    get_work_order_products,
    get_work_orders,
    get_work_order_by_id,
    get_work_order_specifications,
    create_work_order_api,
    update_work_order_api,
    delete_work_order_api
)


work_order_bp = Blueprint(
    "work_order",
    __name__,
    url_prefix="/api/work-orders"
)


# ==================================================
# PRODUCTS DROPDOWN
# ==================================================

work_order_bp.route(
    "/products",
    methods=["GET"]
)(get_work_order_products)


# ==================================================
# DISPLAY ALL WORK ORDERS
# ==================================================

work_order_bp.route(
    "",
    methods=["GET"]
)(get_work_orders)


# ==================================================
# CREATE WORK ORDER
# ==================================================

work_order_bp.route(
    "",
    methods=["POST"]
)(create_work_order_api)


# ==================================================
# GET WORK ORDER SPECIFICATIONS
# ==================================================

work_order_bp.route(
    "/<string:work_order>/specifications",
    methods=["GET"]
)(get_work_order_specifications)


# ==================================================
# GET ONE WORK ORDER
# ==================================================

work_order_bp.route(
    "/<string:work_order>",
    methods=["GET"]
)(get_work_order_by_id)


# ==================================================
# UPDATE WORK ORDER
# ==================================================

work_order_bp.route(
    "/<string:work_order>",
    methods=["PUT"]
)(update_work_order_api)


# ==================================================
# DELETE WORK ORDER
# ==================================================

work_order_bp.route(
    "/<string:work_order>",
    methods=["DELETE"]
)(delete_work_order_api)
