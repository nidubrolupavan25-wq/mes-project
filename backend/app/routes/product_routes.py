from flask import Blueprint, jsonify, request
from app.controllers import product_controller

product_bp = Blueprint("product_catalogue", __name__, url_prefix="/api")


def _get_json_body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


# ---------------- PRODUCT TYPES ----------------

@product_bp.route("/product-types", methods=["GET"])
def list_product_types():
    payload, status = product_controller.get_all_product_types()
    return jsonify(payload), status


@product_bp.route("/product-types", methods=["POST"])
def create_product_type():
    payload, status = product_controller.create_product_type(_get_json_body())
    return jsonify(payload), status


@product_bp.route("/product-types/<int:serial_no>", methods=["PUT"])
def update_product_type(serial_no: int):
    payload, status = product_controller.update_product_type(serial_no, _get_json_body())
    return jsonify(payload), status


@product_bp.route("/product-types/<int:serial_no>", methods=["DELETE"])
def delete_product_type(serial_no: int):
    payload, status = product_controller.delete_product_type(serial_no)
    return jsonify(payload), status


# ---------------- PRODUCTS ----------------

@product_bp.route("/products", methods=["GET"])
def list_products():
    payload, status = product_controller.get_all_products()
    return jsonify(payload), status


@product_bp.route("/products/<int:product_id>", methods=["GET"])
def get_product(product_id: int):
    payload, status = product_controller.get_product_by_id(product_id)
    return jsonify(payload), status


@product_bp.route("/products", methods=["POST"])
def create_product():
    payload, status = product_controller.create_product(_get_json_body())
    return jsonify(payload), status


@product_bp.route("/products/<int:product_id>", methods=["PUT"])
def update_product(product_id: int):
    payload, status = product_controller.update_product(product_id, _get_json_body())
    return jsonify(payload), status


@product_bp.route("/products/<int:product_id>", methods=["DELETE"])
def delete_product(product_id: int):
    payload, status = product_controller.delete_product(product_id)
    return jsonify(payload), status