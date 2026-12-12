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
        password=os.getenv("DB_PASSWORD"),
    )


def get_all_machines():
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT
                    machine_id AS id,
                    machine_id,
                    machine_name AS name,
                    machine_name,
                    machine_type AS functionality,
                    machine_type,
                    capacity
                FROM public.machines
                ORDER BY machine_id ASC
            """)
            rows = cursor.fetchall()

        return [dict(row) for row in rows]

    finally:
        conn.close()


def get_machine_by_id(machine_id):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT
                    machine_id AS id,
                    machine_id,
                    machine_name AS name,
                    machine_name,
                    machine_type AS functionality,
                    machine_type,
                    capacity
                FROM public.machines
                WHERE machine_id = %s
            """, (machine_id,))
            row = cursor.fetchone()

        return dict(row) if row else None

    finally:
        conn.close()


def create_machine(data):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                INSERT INTO public.machines (
                    machine_name,
                    machine_type,
                    capacity
                )
                VALUES (%s, %s, %s)
                RETURNING
                    machine_id AS id,
                    machine_id,
                    machine_name AS name,
                    machine_name,
                    machine_type AS functionality,
                    machine_type,
                    capacity
            """, (
                data["name"],
                data["functionality"],
                data["capacity"],
            ))
            row = cursor.fetchone()

        conn.commit()
        return dict(row) if row else None

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def update_machine(machine_id, data):
    conn = get_db_connection()

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                UPDATE public.machines
                SET
                    machine_name = %s,
                    machine_type = %s,
                    capacity = %s
                WHERE machine_id = %s
                RETURNING
                    machine_id AS id,
                    machine_id,
                    machine_name AS name,
                    machine_name,
                    machine_type AS functionality,
                    machine_type,
                    capacity
            """, (
                data["name"],
                data["functionality"],
                data["capacity"],
                machine_id,
            ))
            row = cursor.fetchone()

        conn.commit()
        return dict(row) if row else None

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def delete_machine(machine_id):
    conn = get_db_connection()

    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                DELETE FROM public.machines
                WHERE machine_id = %s
            """, (machine_id,))
            deleted = cursor.rowcount > 0

        conn.commit()
        return deleted

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()