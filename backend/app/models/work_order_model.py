
import os
import psycopg2
from psycopg2.extras import RealDictCursor


def get_db_connection():
    database_url = os.getenv("DATABASE_URL")

    if database_url:
        return psycopg2.connect(database_url)

    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", "5432"),
        database=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD")
    )


# ==================================================
# GET ALL PRODUCTS
# ==================================================

def get_all_products():
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT
                    product_id,
                    product_name
                FROM public.master_products
                ORDER BY product_name ASC
            """)

            return cursor.fetchall()

    finally:
        conn.close()


# ==================================================
# GET PRODUCT BY ID
# ==================================================

def get_product_by_id(product_id):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT
                    product_id,
                    product_name
                FROM public.master_products
                WHERE product_id = %s
            """, (product_id,))

            return cursor.fetchone()

    finally:
        conn.close()


# ==================================================
# GET ALL WORK ORDERS
# ==================================================

def get_all_work_orders():
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT
                    work_order,
                    company_name,
                    customer_name,
                    email,
                    phone,
                    client_address,
                    city,
                    state,
                    zip,
                    product,
                    order_received_date,
                    expected_delivery_date,
                    quantity,
                    batch_size,
                    length_usl,
                    length_lsl,
                    weight_usl,
                    weight_lsl,
                    diameter_usl,
                    diameter_lsl,
                    surface_usl,
                    surface_lsl
                FROM public.orders
                ORDER BY work_order DESC
            """)

            return cursor.fetchall()

    finally:
        conn.close()


# ==================================================
# GET SINGLE WORK ORDER
# ==================================================

def get_work_order(work_order):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT *
                FROM public.orders
                WHERE work_order = %s
            """, (work_order,))

            return cursor.fetchone()

    finally:
        conn.close()


# ==================================================
# CREATE WORK ORDER
# ==================================================

def create_work_order(data):
    conn = get_db_connection()

    field_mapping = {
        "work_order": "work_order",
        "company_name": "company_name",
        "customer_name": "customer_name",
        "email": "email",
        "phone": "phone",
        "client_address": "client_address",
        "city": "city",
        "state": "state",
        "zip": "zip",
        "product": "product",
        "order_received_date": "order_received_date",
        "expected_delivery_date": "expected_delivery_date",
        "quantity": "quantity",
        "batch_size": "batch_size",
        "length_usl": "length_usl",
        "length_lsl": "length_lsl",
        "weight_usl": "weight_usl",
        "weight_lsl": "weight_lsl",
        "diameter_usl": "diameter_usl",
        "diameter_lsl": "diameter_lsl",
        "surface_usl": "surface_usl",
        "surface_lsl": "surface_lsl",
        "attachment": "attachment"
    }

    values_by_column = {}

    for frontend_field, db_column in field_mapping.items():
        if frontend_field in data:
            values_by_column[db_column] = data[frontend_field]

    if not values_by_column.get("work_order"):
        raise ValueError("Work Order number is required")

    columns = list(values_by_column.keys())
    values = [values_by_column[column] for column in columns]

    placeholders = ", ".join(["%s"] * len(columns))
    column_names = ", ".join(columns)

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute(
                f"""
                INSERT INTO public.orders ({column_names})
                VALUES ({placeholders})
                RETURNING *
                """,
                values
            )

            result = cursor.fetchone()

        conn.commit()
        return result

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


# ==================================================
# UPDATE WORK ORDER
# ==================================================

def update_work_order(work_order, data):
    conn = get_db_connection()

    field_mapping = {
        "company_name": "company_name",
        "customer_name": "customer_name",
        "email": "email",
        "phone": "phone",
        "client_address": "client_address",
        "city": "city",
        "state": "state",
        "zip": "zip",
        "product": "product",
        "order_received_date": "order_received_date",
        "expected_delivery_date": "expected_delivery_date",
        "quantity": "quantity",
        "batch_size": "batch_size",
        "length_usl": "length_usl",
        "length_lsl": "length_lsl",
        "weight_usl": "weight_usl",
        "weight_lsl": "weight_lsl",
        "diameter_usl": "diameter_usl",
        "diameter_lsl": "diameter_lsl",
        "surface_usl": "surface_usl",
        "surface_lsl": "surface_lsl",
        "attachment": "attachment"
    }

    values_by_column = {}

    for frontend_field, db_column in field_mapping.items():
        if frontend_field in data:
            values_by_column[db_column] = data[frontend_field]

    if not values_by_column:
        conn.close()
        raise ValueError("No valid fields provided for update")

    updates = [
        f"{column} = %s"
        for column in values_by_column
    ]

    values = list(values_by_column.values())
    values.append(work_order)

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute(
                f"""
                UPDATE public.orders
                SET {", ".join(updates)}
                WHERE work_order = %s
                RETURNING *
                """,
                values
            )

            result = cursor.fetchone()

        conn.commit()
        return result

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


# ==================================================
# DELETE WORK ORDER
# ==================================================

def delete_work_order(work_order):
    conn = get_db_connection()

    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                DELETE FROM public.orders
                WHERE work_order = %s
            """, (work_order,))

            deleted = cursor.rowcount > 0

        conn.commit()
        return deleted

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()
