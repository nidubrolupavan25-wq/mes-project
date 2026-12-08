from app.config.database import get_db_conn


def _safe_count(conn, sql, params=()):
    try:
        row = conn.execute(sql, params).fetchone()
        if not row:
            return 0
        if isinstance(row, dict):
            return int(next(iter(row.values())) or 0)
        return int(row[0] or 0)
    except Exception:
        return 0


def get_dashboard_summary(user_id):
    with get_db_conn() as conn:
        user = conn.execute(
            """
            SELECT
                id,
                username,
                access_level::text AS access_level,
                email,
                phone
            FROM public.users
            WHERE id = %s
            LIMIT 1
            """,
            (user_id,),
        ).fetchone()

        if not user:
            return {"success": False, "message": "User not found"}, 404

        total_work_orders = _safe_count(
            conn, "SELECT COUNT(DISTINCT work_order) AS cnt FROM work_order"
        )
        in_progress = _safe_count(
            conn,
            "SELECT COUNT(DISTINCT work_order_id) AS cnt FROM machine_assignments WHERE status = 'pending'",
        )
        completed = _safe_count(
            conn,
            "SELECT COUNT(DISTINCT work_order_id) AS cnt FROM machine_assignments WHERE status = 'completed'",
        )

        overall_oee = "N/A"
        try:
            rows = conn.execute(
                "SELECT oee FROM oee_dwm WHERE date_column::date = CURRENT_DATE"
            ).fetchall()
            if rows:
                values = [
                    float(r["oee"] if isinstance(r, dict) else r[0])
                    for r in rows
                    if (r["oee"] if isinstance(r, dict) else r[0]) is not None
                ]
                if values:
                    overall_oee = f"{(sum(values) / len(values)) * 100:.2f}"
        except Exception:
            overall_oee = "N/A"

        user_payload = (
            dict(user)
            if isinstance(user, dict)
            else {
                "id": user[0],
                "username": user[1],
                "access_level": user[2],
                "email": user[3],
                "phone": user[4],
            }
        )

        return {
            "success": True,
            "user": user_payload,
            "counts": {
                "total_work_orders": total_work_orders,
                "in_progress": in_progress,
                "completed": completed,
            },
            "overall_oee": overall_oee,
        }, 200

from app.config.database import get_db_conn


def _safe_count(conn, sql, params=()):
    try:
        row = conn.execute(sql, params).fetchone()
        if not row:
            return 0
        if isinstance(row, dict):
            return int(next(iter(row.values())) or 0)
        return int(row[0] or 0)
    except Exception:
        return 0


def get_dashboard_summary(user_id):
    with get_db_conn() as conn:
        user = conn.execute(
            """
            SELECT
                id,
                username,
                access_level::text AS access_level,
                email,
                phone
            FROM public.users
            WHERE id = %s
            LIMIT 1
            """,
            (user_id,),
        ).fetchone()

        if not user:
            return {"success": False, "message": "User not found"}, 404

        total_work_orders = _safe_count(
            conn, "SELECT COUNT(DISTINCT work_order) AS cnt FROM work_order"
        )
        in_progress = _safe_count(
            conn,
            "SELECT COUNT(DISTINCT work_order_id) AS cnt FROM machine_assignments WHERE status = 'pending'",
        )
        completed = _safe_count(
            conn,
            "SELECT COUNT(DISTINCT work_order_id) AS cnt FROM machine_assignments WHERE status = 'completed'",
        )

        overall_oee = "N/A"
        try:
            rows = conn.execute(
                "SELECT oee FROM oee_dwm WHERE date_column::date = CURRENT_DATE"
            ).fetchall()
            if rows:
                values = [
                    float(r["oee"] if isinstance(r, dict) else r[0])
                    for r in rows
                    if (r["oee"] if isinstance(r, dict) else r[0]) is not None
                ]
                if values:
                    overall_oee = f"{(sum(values) / len(values)) * 100:.2f}"
        except Exception:
            overall_oee = "N/A"

        user_payload = (
            dict(user)
            if isinstance(user, dict)
            else {
                "id": user[0],
                "username": user[1],
                "access_level": user[2],
                "email": user[3],
                "phone": user[4],
            }
        )

        return {
            "success": True,
            "user": user_payload,
            "counts": {
                "total_work_orders": total_work_orders,
                "in_progress": in_progress,
                "completed": completed,
            },
            "overall_oee": overall_oee,
        }, 200