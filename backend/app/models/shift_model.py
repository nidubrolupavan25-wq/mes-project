from psycopg2.extras import RealDictCursor
from app.models.machine_model import get_db_connection


def get_all_shifts():
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT
                    shift_id AS id,
                    shift_id,
                    shift_name,
                    start_time,
                    end_time,
                    duration_hours,
                    supervisor
                FROM public.shifts
                ORDER BY shift_id ASC
            """)
            rows = cursor.fetchall()

        return [dict(row) for row in rows]

    finally:
        conn.close()


def get_shift_by_id(shift_id):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT
                    shift_id AS id,
                    shift_id,
                    shift_name,
                    start_time,
                    end_time,
                    duration_hours,
                    supervisor
                FROM public.shifts
                WHERE shift_id = %s
            """, (shift_id,))
            row = cursor.fetchone()

        return dict(row) if row else None

    finally:
        conn.close()


def create_shift(data):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                INSERT INTO public.shifts (
                    shift_name,
                    start_time,
                    end_time,
                    duration_hours,
                    supervisor
                )
                VALUES (%s, %s::time, %s::time, %s, %s)
                RETURNING
                    shift_id AS id,
                    shift_id,
                    shift_name,
                    start_time,
                    end_time,
                    duration_hours,
                    supervisor
            """, (
                data["shift_name"],
                data["start_time"],
                data["end_time"],
                data["duration_hours"],
                data["supervisor"],
            ))
            row = cursor.fetchone()

        conn.commit()
        return dict(row) if row else None

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def update_shift(shift_id, data):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                UPDATE public.shifts
                SET
                    shift_name = %s,
                    start_time = %s::time,
                    end_time = %s::time,
                    duration_hours = %s,
                    supervisor = %s
                WHERE shift_id = %s
                RETURNING
                    shift_id AS id,
                    shift_id,
                    shift_name,
                    start_time,
                    end_time,
                    duration_hours,
                    supervisor
            """, (
                data["shift_name"],
                data["start_time"],
                data["end_time"],
                data["duration_hours"],
                data["supervisor"],
                shift_id,
            ))
            row = cursor.fetchone()

        conn.commit()
        return dict(row) if row else None

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def delete_shift(shift_id):
    conn = get_db_connection()

    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                DELETE FROM public.shifts
                WHERE shift_id = %s
            """, (shift_id,))
            deleted = cursor.rowcount > 0

        conn.commit()
        return deleted

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def create_shift_assignment(data):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                INSERT INTO public.shift_assignments (
                    shift_name,
                    employee,
                    assignment_date,
                    machine
                )
                VALUES (%s, %s, %s::date, %s)
                RETURNING
                    assignment_id AS id,
                    assignment_id,
                    shift_name,
                    employee,
                    assignment_date,
                    machine
            """, (
                data["shift_name"],
                data["employee"],
                data["assignment_date"],
                data.get("machine"),
            ))
            row = cursor.fetchone()

        conn.commit()
        return dict(row) if row else None

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()