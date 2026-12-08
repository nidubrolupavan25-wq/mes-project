from datetime import datetime, timedelta, date, time
from decimal import Decimal, InvalidOperation
from uuid import UUID

from psycopg2.extras import RealDictCursor

from app.models.scheduling_model import get_connection, fetch_all, fetch_one


# ============================================================
# JSON SERIALIZATION
# ============================================================
def make_json_safe(value):
    """Convert PostgreSQL values into JSON-serializable values."""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.isoformat(timespec="seconds")
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, time):
        return value.isoformat(timespec="seconds")
    if isinstance(value, timedelta):
        return value.total_seconds()
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, memoryview):
        value = value.tobytes()
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="replace")
    if isinstance(value, UUID):
        return str(value)
    if isinstance(value, dict):
        return {key: make_json_safe(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [make_json_safe(item) for item in value]
    return value


def _parse_start_time(value):
    if not value:
        raise ValueError("Batch start date and time are required")
    try:
        # Browser datetime-local values are normally YYYY-MM-DDTHH:MM.
        return datetime.fromisoformat(str(value).strip())
    except (TypeError, ValueError):
        raise ValueError("Invalid batch start date and time")


def _get_product_materials(cursor, product_name, lock_stock=False):
    """Return recipe material requirements using the original MES schema.

    recipe_materials is related to recipe_products through product_id in the
    supplied MES SQL. Stock is stored in raw_mat_sup.current_stock.
    """
    cursor.execute(
        """
        SELECT
            rm.material_name,
            rm.material_quantity_per_product
        FROM recipe_products rp
        INNER JOIN recipe_materials rm
            ON rm.product_id = rp.product_id
        WHERE TRIM(rp.product_name) = TRIM(%s)
        ORDER BY rm.material_name
        """,
        (product_name,),
    )
    materials = cursor.fetchall()
    result = []

    for material in materials:
        cursor.execute(
            """
            SELECT id, current_stock
            FROM raw_mat_sup
            WHERE LOWER(TRIM(material_name)) = LOWER(TRIM(%s))
            ORDER BY id
            LIMIT 1
            """ + (" FOR UPDATE" if lock_stock else ""),
            (material["material_name"],),
        )
        stock = cursor.fetchone()
        result.append(
            {
                "material_name": material["material_name"],
                "material_quantity_per_product": material[
                    "material_quantity_per_product"
                ],
                "stock_id": stock["id"] if stock else None,
                "current_stock": stock["current_stock"] if stock else None,
            }
        )
    return result


# ============================================================
# AVAILABLE WORK ORDERS - original index.php behavior
# ============================================================
def get_work_orders():
    rows = fetch_all(
        """
        SELECT
            TRIM(bo.work_order) AS work_order,
            COUNT(DISTINCT TRIM(bo.batch_id)) AS batch_order_count,
            COUNT(DISTINCT TRIM(ms.batch_id)) AS scheduled_batch_count
        FROM batch_orders bo
        LEFT JOIN master_scheduling2 ms
            ON TRIM(ms.work_order) = TRIM(bo.work_order)
            AND TRIM(ms.batch_id) = TRIM(bo.batch_id)
        GROUP BY TRIM(bo.work_order)
        HAVING COUNT(DISTINCT TRIM(bo.batch_id))
             > COUNT(DISTINCT TRIM(ms.batch_id))
        ORDER BY TRIM(bo.work_order)
        """
    )
    return make_json_safe(rows)


# ============================================================
# WORK ORDER DETAILS + BATCH CARDS + STOCK VALIDATION
# Original info.php and info1.php behavior
# ============================================================
def get_work_order_details(work_order):
    work_order = (work_order or "").strip()
    if not work_order:
        raise ValueError("Work Order is required")

    order = fetch_one(
        """
        SELECT
            TRIM(work_order) AS work_order,
            quantity,
            batch_size,
            product,
            product AS product_name
        FROM batch_orders
        WHERE TRIM(work_order) = TRIM(%s)
        ORDER BY id
        LIMIT 1
        """,
        (work_order,),
    )
    if not order:
        raise ValueError("Work order not found")

    batches = fetch_all(
        """
        SELECT
            TRIM(bo.batch_id) AS batch_id,
            MAX(bo.batch_quantity) AS batch_quantity,
            MAX(bo.product) AS product_name,
            MAX(bo.expected_delivery_date) AS expected_delivery_date,
            MAX(bo.status) AS batch_status,
            CASE
                WHEN COUNT(ms.batch_id) > 0 THEN 1
                ELSE 0
            END AS is_scheduled
        FROM batch_orders bo
        LEFT JOIN master_scheduling2 ms
            ON TRIM(ms.work_order) = TRIM(bo.work_order)
            AND TRIM(ms.batch_id) = TRIM(bo.batch_id)
        WHERE TRIM(bo.work_order) = TRIM(%s)
        GROUP BY TRIM(bo.batch_id)
        ORDER BY TRIM(bo.batch_id)
        """,
        (work_order,),
    )

    order["batch_count"] = len(batches)
    order["batches"] = batches

    # Original info.php blocks scheduling if any recipe material stock is
    # below 1000. The original MES schema links materials by product_id.
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            materials = _get_product_materials(cursor, order["product"])
            low_stock = []
            for item in materials:
                current_stock = item["current_stock"]
                if current_stock is None or Decimal(str(current_stock)) < 1000:
                    low_stock.append(
                        {
                            "material_name": item["material_name"],
                            "current_stock": current_stock if current_stock is not None else 0,
                        }
                    )
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    order["low_stock_materials"] = low_stock
    return make_json_safe(order)


# ============================================================
# SHIFTS
# ============================================================
def get_shifts():
    rows = fetch_all(
        """
        SELECT shift_id, shift_name, start_time, end_time
        FROM shifts
        ORDER BY shift_id
        """
    )
    return make_json_safe(rows)


# ============================================================
# PREVIOUS SCHEDULED END TIME
# Use the final machine end time of the latest scheduled work.
# This prevents the next batch from starting before the previous batch
# has finished all its sequential machine operations.
# ============================================================
def get_previous_end_time():
    row = fetch_one(
        """
        SELECT MAX(end_time) AS previous_end_time
        FROM master_scheduling2
        WHERE LOWER(status) = 'scheduled'
        """
    )
    value = row["previous_end_time"] if row else None
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%dT%H:%M")
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, time):
        return value.strftime("%H:%M")
    return str(value).replace(" ", "T")[:16]


# ============================================================
# FIRST UNSCHEDULED BATCH - original scheduling.php behavior
# ============================================================
def get_next_batch(work_order):
    work_order = (work_order or "").strip()
    if not work_order:
        raise ValueError("Work Order is required")

    row = fetch_one(
        """
        SELECT TRIM(bo.batch_id) AS batch_id
        FROM batch_orders bo
        WHERE TRIM(bo.work_order) = TRIM(%s)
          AND NOT EXISTS (
              SELECT 1
              FROM master_scheduling2 ms
              WHERE TRIM(ms.work_order) = TRIM(bo.work_order)
                AND TRIM(ms.batch_id) = TRIM(bo.batch_id)
          )
        GROUP BY TRIM(bo.batch_id)
        ORDER BY TRIM(bo.batch_id)
        LIMIT 1
        """,
        (work_order,),
    )
    return make_json_safe(row)


# ============================================================
# MACHINES + SHIFT OPERATORS - original fetch_machines.php behavior
# ============================================================
def get_machines(batch_id, shift_name, start_time):
    batch_id = (batch_id or "").strip()
    shift_name = (shift_name or "").strip()
    if not batch_id or not shift_name:
        raise ValueError("Batch ID and Shift are required")

    assignment_date = _parse_start_time(start_time).date()
    machines = fetch_all(
        """
        SELECT DISTINCT machine, timer
        FROM batch_orders
        WHERE TRIM(batch_id) = TRIM(%s)
        ORDER BY machine
        """,
        (batch_id,),
    )

    for item in machines:
        operator = fetch_one(
            """
            SELECT employee
            FROM shift_assignments
            WHERE TRIM(machine) = TRIM(%s)
              AND TRIM(shift_name) = TRIM(%s)
              AND assignment_date = %s
            ORDER BY assignment_id
            LIMIT 1
            """,
            (item["machine"], shift_name, assignment_date),
        )
        item["operator"] = operator["employee"] if operator else None
        item["has_operator"] = bool(item["operator"])

    return make_json_safe(machines)


# ============================================================
# CREATE BATCH SCHEDULE
# Original schedule_process.php behavior:
# - machine operations run sequentially
# - each machine uses its assigned operator
# - insert into master_scheduling2 and master_mes
# - deduct recipe material stock once per batch
# - update batch_orders status
# All DB changes are committed as one PostgreSQL transaction.
# ============================================================
def create_schedule(payload):
    payload = payload or {}
    work_order = (payload.get("work_order") or "").strip()
    batch_id = (payload.get("batch_id") or "").strip()
    shift = (payload.get("shift") or "").strip()
    requested_start = _parse_start_time(payload.get("start_time"))

    if not all([work_order, batch_id, shift]):
        raise ValueError("Work Order, Batch ID and Shift are required")

    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            # Lock this batch's source rows to prevent two requests scheduling it
            # at the same time.
            cursor.execute(
                """
                SELECT id
                FROM batch_orders
                WHERE TRIM(work_order) = TRIM(%s)
                  AND TRIM(batch_id) = TRIM(%s)
                FOR UPDATE
                """,
                (work_order, batch_id),
            )
            source_rows = cursor.fetchall()
            if not source_rows:
                raise ValueError("Batch does not belong to this Work Order")

            cursor.execute(
                """
                SELECT COUNT(*) AS total
                FROM master_scheduling2
                WHERE TRIM(work_order) = TRIM(%s)
                  AND TRIM(batch_id) = TRIM(%s)
                """,
                (work_order, batch_id),
            )
            if int(cursor.fetchone()["total"] or 0) > 0:
                raise ValueError("Batch already scheduled")

            # Do not allow this batch to start before the previous batch has
            # completed its final machine operation.
            cursor.execute(
                """
                SELECT MAX(end_time) AS previous_end
                FROM master_scheduling2
                WHERE LOWER(status) = 'scheduled'
                """
            )
            previous_row = cursor.fetchone()
            previous_end = previous_row["previous_end"] if previous_row else None
            if previous_end and requested_start < previous_end:
                raise ValueError(
                    "Start time must be after previous scheduled end time: "
                    + previous_end.strftime("%Y-%m-%d %H:%M")
                )

            cursor.execute(
                """
                SELECT
                    batch_size,
                    batch_quantity,
                    product AS product_name,
                    product_code AS product_id
                FROM batch_orders
                WHERE TRIM(work_order) = TRIM(%s)
                  AND TRIM(batch_id) = TRIM(%s)
                ORDER BY id
                LIMIT 1
                """,
                (work_order, batch_id),
            )
            batch = cursor.fetchone()
            if not batch:
                raise ValueError("Batch details not found")

            cursor.execute(
                """
                SELECT DISTINCT machine, timer
                FROM batch_orders
                WHERE TRIM(work_order) = TRIM(%s)
                  AND TRIM(batch_id) = TRIM(%s)
                ORDER BY machine
                """,
                (work_order, batch_id),
            )
            machine_rows = cursor.fetchall()
            if not machine_rows:
                raise ValueError("No machines found for this batch")

            schedule_rows = []
            current_start = requested_start

            for machine_row in machine_rows:
                machine_name = machine_row["machine"]
                if not machine_name:
                    raise ValueError("A machine name is missing for this batch")

                cursor.execute(
                    """
                    SELECT employee
                    FROM shift_assignments
                    WHERE TRIM(machine) = TRIM(%s)
                      AND TRIM(shift_name) = TRIM(%s)
                      AND assignment_date = %s
                    ORDER BY assignment_id
                    LIMIT 1
                    """,
                    (machine_name, shift, requested_start.date()),
                )
                assigned = cursor.fetchone()
                if not assigned or not assigned.get("employee"):
                    raise ValueError(
                        f"No operator assigned for {machine_name} on {shift} "
                        f"({requested_start.date().isoformat()})"
                    )

                try:
                    timer_minutes = int(machine_row["timer"] or 0)
                except (TypeError, ValueError):
                    timer_minutes = 0
                if timer_minutes <= 0:
                    raise ValueError(f"Invalid timer for {machine_name}")

                end_time = current_start + timedelta(minutes=timer_minutes)
                schedule_rows.append(
                    {
                        "machine": machine_name,
                        "operator": assigned["employee"],
                        "timer": timer_minutes,
                        "start": current_start,
                        "end": end_time,
                    }
                )
                # Critical: next machine starts when the previous machine ends.
                current_start = end_time

            # Lock/check material stock before inserting schedule rows.
            materials = _get_product_materials(
                cursor, batch["product_name"], lock_stock=True
            )
            stock_updates = []
            for material in materials:
                if material["stock_id"] is None or material["current_stock"] is None:
                    raise ValueError(
                        f"Stock record not found for material: {material['material_name']}"
                    )
                try:
                    per_product = Decimal(
                        str(material["material_quantity_per_product"] or 0)
                    )
                    current_stock = Decimal(str(material["current_stock"] or 0))
                    batch_quantity = Decimal(str(batch["batch_quantity"] or 0))
                except (InvalidOperation, TypeError, ValueError):
                    raise ValueError(
                        f"Invalid stock quantity for {material['material_name']}"
                    )

                required_quantity = per_product * batch_quantity
                if current_stock < required_quantity:
                    raise ValueError(
                        f"Insufficient stock for {material['material_name']}. "
                        f"Available: {current_stock}, Required: {required_quantity}"
                    )
                stock_updates.append(
                    (required_quantity, material["stock_id"], material["material_name"])
                )

            # Save one row per machine in both scheduling tables.
            for row in schedule_rows:
                cursor.execute(
                    """
                    INSERT INTO master_scheduling2 (
                        batch_id, work_order, machine_name, operator,
                        start_time, end_time, shift, timer, batch_size,
                        batch_quantity, product_name, product_id, status
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'scheduled')
                    """,
                    (
                        batch_id,
                        work_order,
                        row["machine"],
                        row["operator"],
                        row["start"],
                        row["end"],
                        shift,
                        row["timer"],
                        batch["batch_size"],
                        batch["batch_quantity"],
                        batch["product_name"],
                        batch["product_id"],
                    ),
                )

                cursor.execute(
                    """
                    INSERT INTO master_mes (
                        work_order, batch_id, batch_size, batch_quantity,
                        product_name, machine_name, operator, start_time,
                        timer, end_time, status, product_id, shift
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                            'scheduled', %s, %s)
                    """,
                    (
                        work_order,
                        batch_id,
                        batch["batch_size"],
                        batch["batch_quantity"],
                        batch["product_name"],
                        row["machine"],
                        row["operator"],
                        row["start"],
                        row["timer"],
                        row["end"],
                        batch["product_id"],
                        shift,
                    ),
                )

            # Deduct material stock once for the batch, not once per machine.
            for required_quantity, stock_id, material_name in stock_updates:
                cursor.execute(
                    """
                    UPDATE raw_mat_sup
                    SET current_stock = current_stock - %s
                    WHERE id = %s
                    """,
                    (required_quantity, stock_id),
                )

            cursor.execute(
                """
                UPDATE batch_orders
                SET status = 'Scheduled'
                WHERE TRIM(work_order) = TRIM(%s)
                  AND TRIM(batch_id) = TRIM(%s)
                """,
                (work_order, batch_id),
            )

        conn.commit()

        return make_json_safe(
            {
                "message": f"Batch {batch_id} scheduled successfully",
                "work_order": work_order,
                "batch_id": batch_id,
                "scheduled_machines": [
                    {
                        "machine": row["machine"],
                        "operator": row["operator"],
                        "start_time": row["start"],
                        "end_time": row["end"],
                        "timer": row["timer"],
                    }
                    for row in schedule_rows
                ],
                "batch_end_time": schedule_rows[-1]["end"],
            }
        )
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


# ============================================================
# DISPLAY SCHEDULED WORK ORDERS - original display_scheduled_wo.php
# ============================================================
def get_scheduled_work_orders(work_order=None):
    sql = """
        SELECT
            work_order,
            batch_id,
            batch_size,
            batch_quantity,
            product_name,
            machine_name,
            operator,
            start_time,
            timer,
            end_time,
            status,
            product_id,
            shift
        FROM master_mes
        WHERE UPPER(status) <> 'NOT YET SCHEDULED'
    """
    params = ()
    if work_order:
        sql += " AND TRIM(work_order) = TRIM(%s)"
        params = (work_order.strip(),)
    sql += " ORDER BY batch_id, start_time, machine_name"
    return make_json_safe(fetch_all(sql, params))


# ============================================================
# SCHEDULED WORK ORDER IDS - original select_work_order.php
# ============================================================
def get_scheduled_work_order_ids():
    rows = fetch_all(
        """
        SELECT DISTINCT TRIM(work_order) AS work_order
        FROM master_mes
        WHERE LOWER(status) = 'scheduled'
        ORDER BY TRIM(work_order)
        """
    )
    return make_json_safe(rows)


# ============================================================
# SCHEDULED BATCH SPECIFICATION
# ============================================================
def get_scheduled_specification(batch_id, machine_name):
    row = fetch_one(
        """
        SELECT *
        FROM master_scheduling2
        WHERE TRIM(batch_id) = TRIM(%s)
          AND TRIM(machine_name) = TRIM(%s)
        ORDER BY start_time
        LIMIT 1
        """,
        (batch_id, machine_name),
    )
    if not row:
        raise ValueError("Scheduled details not found")
    return make_json_safe(row)


# ============================================================
# DELETE SCHEDULED BATCH + RESTORE STOCK
# Original delete_scheduled_wo.php behavior, made transactional.
# ============================================================
def delete_scheduled_batch(batch_id, work_order=None):
    batch_id = (batch_id or "").strip()
    if not batch_id:
        raise ValueError("Batch ID is required")

    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            sql = """
                SELECT work_order, batch_id, product_name, batch_quantity
                FROM master_scheduling2
                WHERE TRIM(batch_id) = TRIM(%s)
            """
            params = [batch_id]
            if work_order:
                sql += " AND TRIM(work_order) = TRIM(%s)"
                params.append(work_order.strip())
            sql += " ORDER BY start_time LIMIT 1 FOR UPDATE"
            cursor.execute(sql, tuple(params))
            scheduled = cursor.fetchone()
            if not scheduled:
                raise ValueError("Scheduled batch not found")

            materials = _get_product_materials(
                cursor, scheduled["product_name"], lock_stock=True
            )
            for material in materials:
                if material["stock_id"] is None:
                    raise ValueError(
                        f"Stock record not found for material: {material['material_name']}"
                    )
                restore_quantity = (
                    Decimal(str(material["material_quantity_per_product"] or 0))
                    * Decimal(str(scheduled["batch_quantity"] or 0))
                )
                cursor.execute(
                    """
                    UPDATE raw_mat_sup
                    SET current_stock = current_stock + %s
                    WHERE id = %s
                    """,
                    (restore_quantity, material["stock_id"]),
                )

            cursor.execute(
                """
                DELETE FROM master_scheduling2
                WHERE TRIM(batch_id) = TRIM(%s)
                  AND TRIM(work_order) = TRIM(%s)
                """,
                (batch_id, scheduled["work_order"]),
            )
            cursor.execute(
                """
                DELETE FROM master_mes
                WHERE TRIM(batch_id) = TRIM(%s)
                  AND TRIM(work_order) = TRIM(%s)
                """,
                (batch_id, scheduled["work_order"]),
            )
            cursor.execute(
                """
                UPDATE batch_orders
                SET status = 'Unscheduled'
                WHERE TRIM(batch_id) = TRIM(%s)
                  AND TRIM(work_order) = TRIM(%s)
                """,
                (batch_id, scheduled["work_order"]),
            )

        conn.commit()
        return {
            "message": f"Batch {batch_id} deleted and material stock restored successfully"
        }
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
