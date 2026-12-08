
import base64
from datetime import date, datetime
from decimal import Decimal

from app.models.work_order_model import (
    get_all_products,
    get_product_by_id,
    get_all_work_orders,
    get_work_order,
    create_work_order,
    update_work_order,
    delete_work_order
)


# ==================================================
# SERIALIZE DATABASE VALUES
# ==================================================

def serialize(value):

    if isinstance(value, (date, datetime)):
        return value.isoformat()

    if isinstance(value, Decimal):
        return float(value)

    if isinstance(value, memoryview):
        value = value.tobytes()

    if isinstance(value, (bytes, bytearray)):
        return base64.b64encode(value).decode("utf-8")

    if isinstance(value, dict):
        return {
            key: serialize(val)
            for key, val in value.items()
        }

    if isinstance(value, (list, tuple)):
        return [
            serialize(item)
            for item in value
        ]

    return value


# ==================================================
# PREPARE WORK ORDER DATA
# ==================================================

def prepare_data(data):

    if not isinstance(data, dict):
        raise ValueError("Invalid work order data")

    result = dict(data)

    numeric_fields = [
        "quantity",
        "batch_size",
        "length_usl",
        "length_lsl",
        "weight_usl",
        "weight_lsl",
        "diameter_usl",
        "diameter_lsl",
        "surface_usl",
        "surface_lsl"
    ]

    for field in numeric_fields:
        if result.get(field) == "":
            result[field] = None

    for field in ["quantity", "batch_size"]:
        if result.get(field) is not None:
            try:
                number = float(result[field])
            except (ValueError, TypeError):
                raise ValueError(f"Invalid {field} value")

            if number <= 0:
                raise ValueError(
                    f"{field} must be greater than zero"
                )

    for field in [
        "order_received_date",
        "expected_delivery_date"
    ]:
        if result.get(field) == "":
            result[field] = None

    # Map frontend address field to database column
    if (
        "company_address" in result
        and "client_address" not in result
    ):
        result["client_address"] = result.pop(
            "company_address"
        )

    # reference_name and product_id are not orders columns
    result.pop("reference_name", None)

    return result


# ==================================================
# GET PRODUCTS FOR DROPDOWN
# ==================================================

def fetch_work_order_products():

    result = get_all_products()

    return serialize(result)


# ==================================================
# GET ALL WORK ORDERS
# ==================================================

def fetch_all_work_orders():

    result = get_all_work_orders()

    return serialize(result)


# ==================================================
# GET SINGLE WORK ORDER
# ==================================================

def fetch_work_order_details(work_order):

    result = get_work_order(work_order)

    if not result:
        return None

    return serialize(result)


# ==================================================
# RESOLVE PRODUCT ID TO PRODUCT NAME
# ==================================================

def resolve_product(data):

    product_id = data.get("product_id")

    if product_id:
        product = get_product_by_id(product_id)

        if not product:
            raise ValueError("Selected product does not exist")

        data["product"] = product["product_name"]

    if not data.get("product"):
        raise ValueError("Product is required")

    data.pop("product_id", None)

    return data


# ==================================================
# CREATE WORK ORDER
# ==================================================

def save_work_order(data):

    data = prepare_data(data)

    if not data.get("work_order"):
        raise ValueError("Work order number is required")

    data = resolve_product(data)

    result = create_work_order(data)

    return serialize(result)


# ==================================================
# UPDATE WORK ORDER
# ==================================================

def modify_work_order(work_order, data):

    data = prepare_data(data)

    if "product_id" in data or "product" in data:
        data = resolve_product(data)

    result = update_work_order(work_order, data)

    if not result:
        return None

    return serialize(result)


# ==================================================
# DELETE WORK ORDER
# ==================================================

def remove_work_order(work_order):

    return delete_work_order(work_order)
