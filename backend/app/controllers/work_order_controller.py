
import os
import uuid
import psycopg2

from flask import request, jsonify, current_app
from werkzeug.utils import secure_filename

from app.services.work_order_service import (
    fetch_work_order_products,
    fetch_all_work_orders,
    fetch_work_order_details,
    save_work_order,
    modify_work_order,
    remove_work_order
)


# ==================================================
# HELPER: SAVE ATTACHMENT
# ==================================================

def save_attachment_file(attachment):

    if not attachment or not attachment.filename:
        return None

    filename = secure_filename(attachment.filename)

    if not filename:
        raise ValueError("Invalid attachment filename")

    file_data = attachment.read()

    if not file_data:
        raise ValueError("Uploaded PDF is empty")

    # Store PDF binary data in PostgreSQL BYTEA column
    return psycopg2.Binary(file_data)


# ==================================================
# GET PRODUCTS
# ==================================================

def get_work_order_products():

    try:
        result = fetch_work_order_products()

        return jsonify({
            "success": True,
            "data": {
                "products": result
            }
        }), 200

    except Exception as error:

        current_app.logger.exception(
            "Get Work Order Products Error"
        )

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# ==================================================
# GET ALL WORK ORDERS
# ==================================================

def get_work_orders():

    try:
        result = fetch_all_work_orders()

        return jsonify({
            "success": True,
            "data": result
        }), 200

    except Exception as error:

        current_app.logger.exception(
            "Get Work Orders Error"
        )

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# ==================================================
# GET SINGLE WORK ORDER
# ==================================================

def get_work_order_by_id(work_order):

    try:
        result = fetch_work_order_details(work_order)

        if not result:
            return jsonify({
                "success": False,
                "message": "Work order not found"
            }), 404

        return jsonify({
            "success": True,
            "data": result
        }), 200

    except Exception as error:

        current_app.logger.exception(
            "Get Work Order Error"
        )

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# ==================================================
# GET WORK ORDER SPECIFICATIONS
# ==================================================

def get_work_order_specifications(work_order):

    try:
        result = fetch_work_order_details(work_order)

        if not result:
            return jsonify({
                "success": False,
                "message": "Work order specifications not found"
            }), 404

        return jsonify({
            "success": True,
            "data": result
        }), 200

    except Exception as error:

        current_app.logger.exception(
            "Get Work Order Specifications Error"
        )

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# ==================================================
# CREATE WORK ORDER
# ==================================================

def create_work_order_api():

    try:

        if request.is_json:
            data = request.get_json(silent=True) or {}
        else:
            data = request.form.to_dict()

        # Generate work order number if not provided
        if not data.get("work_order"):
            data["work_order"] = (
                "WO-" + uuid.uuid4().hex[:7].upper()
            )

        # Handle PDF attachment
        attachment = request.files.get("attachment")

        if attachment and attachment.filename:

            file_data = save_attachment_file(attachment)

            if file_data is not None:
                data["attachment"] = file_data

        # Save work order
        result = save_work_order(data)

        return jsonify({
            "success": True,
            "message": "Work order created successfully",
            "data": result
        }), 201

    except ValueError as error:

        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except Exception as error:

        current_app.logger.exception(
            "Create Work Order Error"
        )

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# ==================================================
# UPDATE WORK ORDER
# ==================================================

def update_work_order_api(work_order):

    try:

        if request.is_json:
            data = request.get_json(silent=True) or {}
        else:
            data = request.form.to_dict()

        # Handle new PDF attachment if provided
        attachment = request.files.get("attachment")

        if attachment and attachment.filename:

            file_data = save_attachment_file(attachment)

            if file_data is not None:
                data["attachment"] = file_data

        # Update work order
        result = modify_work_order(work_order, data)

        if not result:

            return jsonify({
                "success": False,
                "message": "Work order not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Work order updated successfully",
            "data": result
        }), 200

    except ValueError as error:

        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except Exception as error:

        current_app.logger.exception(
            "Update Work Order Error"
        )

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# ==================================================
# DELETE WORK ORDER
# ==================================================

def delete_work_order_api(work_order):

    try:

        result = remove_work_order(work_order)

        if not result:

            return jsonify({
                "success": False,
                "message": "Work order not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Work order deleted successfully"
        }), 200

    except Exception as error:

        current_app.logger.exception(
            "Delete Work Order Error"
        )

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500
