from decimal import Decimal, InvalidOperation
from psycopg2 import errors as pg_errors
from psycopg2.extras import RealDictCursor
from app.config.database import get_db_conn


def _parse_quantity(value):
    try:
        qty = Decimal(str(value).strip())
    except (InvalidOperation, ValueError, TypeError):
        return None, "Product quantity must be a valid number."
    if qty < 0:
        return None, "Product quantity cannot be negative."
    return qty, None


def _validate_product_payload(data: dict):
    product_type = str(data.get("product_type", "")).strip()
    product_name = str(data.get("product_name", "")).strip()
    product_code = str(data.get("product_code", "")).strip()
    product_measures = str(data.get("product_measures", "")).strip()
    model_raw = data.get("model")
    model = str(model_raw).strip() if model_raw is not None and str(model_raw).strip() != "" else None

    if not product_type or not product_name or not product_code or not product_measures:
        return None, "Product type, name, code, and measures are required."

    qty, qty_err = _parse_quantity(data.get("product_quantity"))
    if qty_err:
        return None, qty_err

    return {
        "product_type": product_type,
        "product_name": product_name,
        "product_code": product_code,
        "product_quantity": qty,
        "product_measures": product_measures,
        "model": model,
    }, None


def _serialize_product(row: dict) -> dict:
    item = dict(row)
    if isinstance(item.get("product_quantity"), Decimal):
        item["product_quantity"] = float(item["product_quantity"])
    return item


# ---------------- PRODUCT TYPES ----------------

def get_all_product_types():
    with get_db_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                'SELECT "serial_no", "product_type", "product_type_code" '
                'FROM "master_product_types" ORDER BY "serial_no" ASC'
            )
            rows = cur.fetchall()
            return [dict(r) for r in rows], 200


def create_product_type(data: dict):
    product_type = str(data.get("product_type", "")).strip()
    product_type_code = str(data.get("product_type_code", "")).strip()

    if not product_type or not product_type_code:
        return {"detail": "Product type and product type code are required."}, 400

    with get_db_conn() as conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    'INSERT INTO "master_product_types" ("product_type", "product_type_code") '
                    'VALUES (%s, %s) '
                    'RETURNING "serial_no", "product_type", "product_type_code"',
                    (product_type, product_type_code),
                )
                row = cur.fetchone()
                return dict(row), 201
        except pg_errors.UniqueViolation:
            return {"detail": "Product type or product type code already exists."}, 400


def update_product_type(serial_no: int, data: dict):
    product_type = str(data.get("product_type", "")).strip()
    product_type_code = str(data.get("product_type_code", "")).strip()

    if not product_type or not product_type_code:
        return {"detail": "Product type and product type code are required."}, 400

    with get_db_conn() as conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    'UPDATE "master_product_types" '
                    'SET "product_type" = %s, "product_type_code" = %s '
                    'WHERE "serial_no" = %s '
                    'RETURNING "serial_no", "product_type", "product_type_code"',
                    (product_type, product_type_code, serial_no),
                )
                row = cur.fetchone()
                if not row:
                    return {"detail": "Product type not found."}, 404
                return dict(row), 200
        except pg_errors.UniqueViolation:
            return {"detail": "Another product type already uses that name or code."}, 400


def delete_product_type(serial_no: int):
    with get_db_conn() as conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    'DELETE FROM "master_product_types" WHERE "serial_no" = %s RETURNING "serial_no"',
                    (serial_no,),
                )
                row = cur.fetchone()
                if not row:
                    return {"detail": "Product type not found."}, 404
                return {"message": "Product type deleted successfully", "serial_no": serial_no}, 200
        except pg_errors.ForeignKeyViolation:
            return {
                "detail": "Cannot delete this product type because products are still linked to it."
            }, 400


# ---------------- PRODUCTS ----------------

def get_all_products():
    with get_db_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                'SELECT "product_id", "product_name", "product_code", "product_type", '
                '"product_type_code", "product_quantity", "product_measures", "model" '
                'FROM "master_products" ORDER BY "product_id" ASC'
            )
            rows = cur.fetchall()
            return [_serialize_product(r) for r in rows], 200


def get_product_by_id(product_id: int):
    with get_db_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                'SELECT "product_id", "product_name", "product_code", "product_type", '
                '"product_type_code", "product_quantity", "product_measures", "model" '
                'FROM "master_products" WHERE "product_id" = %s',
                (product_id,),
            )
            row = cur.fetchone()
            if not row:
                return {"detail": "Product not found."}, 404
            return _serialize_product(row), 200


def create_product(data: dict):
    parsed, err = _validate_product_payload(data)
    if err:
        return {"detail": err}, 400

    with get_db_conn() as conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    'SELECT 1 FROM "master_products" WHERE "product_code" = %s',
                    (parsed["product_code"],),
                )
                if cur.fetchone():
                    return {
                        "detail": "Product already exists. Please enter a unique Product code."
                    }, 400

                cur.execute(
                    'SELECT "product_type_code" FROM "master_product_types" WHERE "product_type" = %s',
                    (parsed["product_type"],),
                )
                type_row = cur.fetchone()
                if not type_row:
                    return {"detail": "Selected product type does not exist."}, 400

                cur.execute(
                    'INSERT INTO "master_products" '
                    '("product_name", "product_code", "product_type", "product_type_code", '
                    '"product_quantity", "product_measures", "model") '
                    'VALUES (%s, %s, %s, %s, %s, %s, %s) '
                    'RETURNING "product_id", "product_name", "product_code", "product_type", '
                    '"product_type_code", "product_quantity", "product_measures", "model"',
                    (
                        parsed["product_name"],
                        parsed["product_code"],
                        parsed["product_type"],
                        type_row["product_type_code"],
                        parsed["product_quantity"],
                        parsed["product_measures"],
                        parsed["model"],
                    ),
                )
                row = cur.fetchone()
                return _serialize_product(row), 201
        except pg_errors.UniqueViolation:
            return {
                "detail": "Product already exists. Please enter a unique Product code."
            }, 400


def update_product(product_id: int, data: dict):
    parsed, err = _validate_product_payload(data)
    if err:
        return {"detail": err}, 400

    with get_db_conn() as conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    'SELECT 1 FROM "master_products" WHERE "product_code" = %s AND "product_id" <> %s',
                    (parsed["product_code"], product_id),
                )
                if cur.fetchone():
                    return {"detail": "Another product already uses this Product code."}, 400

                cur.execute(
                    'SELECT "product_type_code" FROM "master_product_types" WHERE "product_type" = %s',
                    (parsed["product_type"],),
                )
                type_row = cur.fetchone()
                if not type_row:
                    return {"detail": "Selected product type does not exist."}, 400

                cur.execute(
                    'UPDATE "master_products" '
                    'SET "product_name" = %s, "product_code" = %s, "product_type" = %s, '
                    '"product_type_code" = %s, "product_quantity" = %s, "product_measures" = %s, "model" = %s '
                    'WHERE "product_id" = %s '
                    'RETURNING "product_id", "product_name", "product_code", "product_type", '
                    '"product_type_code", "product_quantity", "product_measures", "model"',
                    (
                        parsed["product_name"],
                        parsed["product_code"],
                        parsed["product_type"],
                        type_row["product_type_code"],
                        parsed["product_quantity"],
                        parsed["product_measures"],
                        parsed["model"],
                        product_id,
                    ),
                )
                row = cur.fetchone()
                if not row:
                    return {"detail": "Product not found."}, 404
                return _serialize_product(row), 200
        except pg_errors.UniqueViolation:
            return {"detail": "Another product already uses this Product code."}, 400


def delete_product(product_id: int):
    with get_db_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                'DELETE FROM "master_products" WHERE "product_id" = %s RETURNING "product_id"',
                (product_id,),
            )
            row = cur.fetchone()
            if not row:
                return {"detail": "Product not found."}, 404
            return {"message": "Product deleted successfully", "product_id": product_id}, 200