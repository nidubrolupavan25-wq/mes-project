import os
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
from dotenv import load_dotenv
import psycopg
from psycopg.rows import dict_row

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")


class ExecutionModel:
    @staticmethod
    def get_conn():
        return psycopg.connect(DATABASE_URL, row_factory=dict_row)

    @staticmethod
    def get_table_columns(cur, table_name: str) -> set[str]:
        cur.execute(
            """
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = %s
            """,
            (table_name,),
        )
        return {row["column_name"] for row in cur.fetchall()}

    @classmethod
    def resolve_table(cls, cur, *candidates: str) -> str:
        for cand in candidates:
            if cls.get_table_columns(cur, cand):
                return cand
        return candidates[0]

    @staticmethod
    def _to_int(val: Any, default: Optional[int] = None) -> Optional[int]:
        if val is None:
            return default
        if isinstance(val, int):
            return val
        text = str(val).strip()
        if not text:
            return default
        try:
            return int(float(text))
        except ValueError:
            return default

    def _generate_serials_for_batch(
        self,
        cur,
        work_order: str,
        batch_id: str,
        product_id: Optional[str],
        product_name: Optional[str],
        qty: int,
        batch_size: Optional[str] = None,
        start_time: Optional[str] = None,
        end_time: Optional[str] = None,
        shift: Optional[str] = None,
    ) -> int:
        qc_tbl = self.resolve_table(cur, "prod_bat_wo_qc", "prodbatwoqc")
        count_to_create = max(int(qty or 0), 1)
        cur.execute(
            f"""
            SELECT COUNT(*) AS cnt
            FROM {qc_tbl}
            WHERE work_order = %s AND batch_id = %s
            """,
            (work_order, batch_id),
        )
        existing_row = cur.fetchone()
        existing = int(existing_row["cnt"] or 0) if existing_row else 0
        if existing >= count_to_create:
            return 0

        qc_cols = self.get_table_columns(cur, qc_tbl)
        int_batch_size = self._to_int(batch_size)
        size_val = int_batch_size if int_batch_size is not None else batch_size

        created = 0
        for idx in range(existing + 1, count_to_create + 1):
            serial = f"{work_order}-{batch_id}-{idx:03d}"
            row_map: Dict[str, Any] = {
                "prod_serial_id": serial,
                "work_order": work_order,
                "batch_id": batch_id,
                "batch_size": size_val,
                "batch_quantity": count_to_create,
                "product_name": product_name,
                "start_time": start_time,
                "end_time": end_time if end_time else None,
                "status": "Pending",
                "product_id": product_id,
                "shift": shift,
            }
            valid_cols = [c for c in row_map.keys() if c in qc_cols]
            placeholders = ", ".join(["%s"] * len(valid_cols))
            col_list = ", ".join(valid_cols)
            cur.execute(
                f"INSERT INTO {qc_tbl} ({col_list}) VALUES ({placeholders})",
                tuple(row_map[c] for c in valid_cols),
            )
            created += 1
        return created

    def fetch_available_work_orders(self) -> List[str]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                ms2_tbl = self.resolve_table(cur, "master_scheduling2", "master_scheduling_2")
                ms3_tbl = self.resolve_table(cur, "master_scheduling3", "master_scheduling_3")
                ms4_tbl = self.resolve_table(cur, "master_scheduling4", "master_scheduling_4")

                cur.execute(
                    f"""
                    SELECT work_order, COUNT(*) AS cnt
                    FROM {ms2_tbl}
                    WHERE work_order IS NOT NULL AND work_order <> ''
                    GROUP BY work_order
                    ORDER BY work_order ASC
                    """
                )
                ms2_rows = cur.fetchall()

                cur.execute(
                    f"""
                    SELECT DISTINCT work_order
                    FROM {ms3_tbl}
                    WHERE work_order IS NOT NULL
                      AND LOWER(COALESCE(status, '')) = 'auto executed'
                    """
                )
                auto_done_wos = {
                    str(r["work_order"]).strip()
                    for r in cur.fetchall()
                    if r.get("work_order")
                }

                cur.execute(
                    f"""
                    SELECT work_order, COUNT(*) AS cnt
                    FROM {ms4_tbl}
                    WHERE work_order IS NOT NULL
                      AND LOWER(COALESCE(status, '')) = 'manually executed'
                    GROUP BY work_order
                    """
                )
                manual_done_counts: Dict[str, int] = {}
                for r in cur.fetchall():
                    if r.get("work_order"):
                        manual_done_counts[str(r["work_order"]).strip()] = int(
                            r["cnt"] or 0
                        )

                available: List[str] = []
                for row in ms2_rows:
                    wo_raw = row.get("work_order")
                    if not wo_raw:
                        continue
                    wo = str(wo_raw).strip()
                    if wo in auto_done_wos:
                        continue
                    if manual_done_counts.get(wo, 0) >= int(row.get("cnt") or 0):
                        continue
                    available.append(wo)

                return available

    def find_running_manual(self, work_order: str) -> Optional[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                mes_tbl = self.resolve_table(cur, "master_mes", "mastermes")
                cur.execute(
                    f"""
                    SELECT *
                    FROM {mes_tbl}
                    WHERE work_order = %s AND LOWER(COALESCE(status, '')) = 'running'
                    LIMIT 1
                    """,
                    (work_order,),
                )
                return cur.fetchone()

    def fetch_scheduled_rows_for_wo(self, work_order: str) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                ms2_tbl = self.resolve_table(cur, "master_scheduling2", "master_scheduling_2")
                cur.execute(
                    f"""
                    SELECT *
                    FROM {ms2_tbl}
                    WHERE work_order = %s
                    ORDER BY batch_id ASC, start_time ASC, machine_name ASC
                    """,
                    (work_order,),
                )
                return cur.fetchall()

    def execute_automatic_tx(
        self, work_order: str, rows: List[Dict[str, Any]]
    ) -> Tuple[int, int]:
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        batch_meta_map: Dict[str, Dict[str, Any]] = {}

        with self.get_conn() as conn:
            with conn.cursor() as cur:
                ms3_tbl = self.resolve_table(cur, "master_scheduling3", "master_scheduling_3")
                mes_tbl = self.resolve_table(cur, "master_mes", "mastermes")
                bo_tbl = self.resolve_table(cur, "batch_orders", "batch_order")

                ms3_cols = self.get_table_columns(cur, ms3_tbl)
                mes_cols = self.get_table_columns(cur, mes_tbl)
                bo_cols = self.get_table_columns(cur, bo_tbl)

                for r in rows:
                    start_val = r.get("start_time") or now_str
                    end_val = r.get("end_time") or now_str
                    timer_val = r.get("timer")
                    b_id = r.get("batch_id")
                    m_name = r.get("machine_name")

                    if b_id not in batch_meta_map:
                        batch_meta_map[b_id] = {
                            "qty": r.get("batch_quantity") or 1,
                            "product_id": r.get("product_id"),
                            "product_name": r.get("product_name"),
                            "batch_size": r.get("batch_size"),
                            "start_time": start_val,
                            "end_time": end_val,
                            "shift": r.get("shift"),
                        }

                    cur.execute(
                        f"""
                        SELECT 1
                        FROM {ms3_tbl}
                        WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                        LIMIT 1
                        """,
                        (work_order, b_id, m_name),
                    )
                    if cur.fetchone():
                        cur.execute(
                            f"""
                            UPDATE {ms3_tbl}
                            SET status = %s, end_time = %s
                            WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                            """,
                            ("auto executed", end_val, work_order, b_id, m_name),
                        )
                    else:
                        ms3_map: Dict[str, Any] = {
                            "work_order": work_order,
                            "batch_id": b_id,
                            "batch_size": r.get("batch_size"),
                            "batch_quantity": r.get("batch_quantity"),
                            "product_name": r.get("product_name"),
                            "machine_name": m_name,
                            "operator": r.get("operator"),
                            "start_time": start_val,
                            "timer": timer_val,
                            "end_time": end_val,
                            "status": "auto executed",
                            "product_id": r.get("product_id"),
                            "shift": r.get("shift"),
                        }
                        valid_ms3 = [c for c in ms3_map.keys() if c in ms3_cols]
                        cur.execute(
                            f"""
                            INSERT INTO {ms3_tbl} ({", ".join(valid_ms3)})
                            VALUES ({", ".join(["%s"] * len(valid_ms3))})
                            """,
                            tuple(ms3_map[c] for c in valid_ms3),
                        )

                    cur.execute(
                        f"""
                        SELECT 1
                        FROM {mes_tbl}
                        WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                        LIMIT 1
                        """,
                        (work_order, b_id, m_name),
                    )
                    if cur.fetchone():
                        cur.execute(
                            f"""
                            UPDATE {mes_tbl}
                            SET status = %s, end_time = %s
                            WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                            """,
                            ("Auto Executed", end_val, work_order, b_id, m_name),
                        )
                    else:
                        mes_map: Dict[str, Any] = {
                            "work_order": work_order,
                            "batch_id": b_id,
                            "batch_size": r.get("batch_size"),
                            "batch_quantity": r.get("batch_quantity"),
                            "product_name": r.get("product_name"),
                            "machine_name": m_name,
                            "operator": r.get("operator"),
                            "start_time": start_val,
                            "timer": timer_val,
                            "end_time": end_val,
                            "status": "Auto Executed",
                            "product_id": r.get("product_id"),
                            "shift": r.get("shift"),
                        }
                        valid_mes = [c for c in mes_map.keys() if c in mes_cols]
                        cur.execute(
                            f"""
                            INSERT INTO {mes_tbl} ({", ".join(valid_mes)})
                            VALUES ({", ".join(["%s"] * len(valid_mes))})
                            """,
                            tuple(mes_map[c] for c in valid_mes),
                        )

                total_serials = 0
                for b_id, meta in batch_meta_map.items():
                    total_serials += self._generate_serials_for_batch(
                        cur=cur,
                        work_order=work_order,
                        batch_id=b_id,
                        product_id=meta["product_id"],
                        product_name=meta["product_name"],
                        qty=meta["qty"],
                        batch_size=meta["batch_size"],
                        start_time=meta["start_time"],
                        end_time=meta["end_time"],
                        shift=meta["shift"],
                    )

                    if "status" in bo_cols:
                        cur.execute(
                            f"""
                            UPDATE {bo_tbl}
                            SET status = %s
                            WHERE work_order = %s AND batch_id = %s
                            """,
                            ("Auto Executed", work_order, b_id),
                        )

                conn.commit()
                return len(batch_meta_map), total_serials

    def fetch_manual_batches(self, work_order: str) -> List[str]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                ms2_tbl = self.resolve_table(cur, "master_scheduling2", "master_scheduling_2")
                ms4_tbl = self.resolve_table(cur, "master_scheduling4", "master_scheduling_4")

                cur.execute(
                    f"""
                    SELECT batch_id, machine_name
                    FROM {ms2_tbl}
                    WHERE work_order = %s
                    ORDER BY batch_id ASC, start_time ASC, machine_name ASC
                    """,
                    (work_order,),
                )
                sched_rows = cur.fetchall()

                batches_order: List[str] = []
                machines_by_batch: Dict[str, List[str]] = {}
                for r in sched_rows:
                    b_id = r.get("batch_id")
                    m_name = r.get("machine_name")
                    if b_id not in batches_order:
                        batches_order.append(b_id)
                        machines_by_batch[b_id] = []
                    if m_name:
                        machines_by_batch[b_id].append(m_name)

                cur.execute(
                    f"""
                    SELECT batch_id, machine_name
                    FROM {ms4_tbl}
                    WHERE work_order = %s
                    """,
                    (work_order,),
                )
                done_pairs = {
                    (r.get("batch_id"), r.get("machine_name"))
                    for r in cur.fetchall()
                }

                available_batches: List[str] = []
                for b_id in batches_order:
                    b_machines = machines_by_batch.get(b_id, [])
                    if not b_machines:
                        continue
                    remaining = [m for m in b_machines if (b_id, m) not in done_pairs]
                    if remaining:
                        available_batches.append(b_id)

                return available_batches

    def fetch_manual_next_machine(
        self, work_order: str, batch_id: str
    ) -> Dict[str, Any]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                mes_tbl = self.resolve_table(cur, "master_mes", "mastermes")
                ms2_tbl = self.resolve_table(cur, "master_scheduling2", "master_scheduling_2")
                ms4_tbl = self.resolve_table(cur, "master_scheduling4", "master_scheduling_4")

                cur.execute(
                    f"""
                    SELECT *
                    FROM {mes_tbl}
                    WHERE work_order = %s
                      AND batch_id = %s
                      AND LOWER(COALESCE(status, '')) = 'running'
                    LIMIT 1
                    """,
                    (work_order, batch_id),
                )
                running_row = cur.fetchone()

                cur.execute(
                    f"""
                    SELECT *
                    FROM {ms2_tbl}
                    WHERE work_order = %s AND batch_id = %s
                    ORDER BY start_time ASC, machine_name ASC
                    """,
                    (work_order, batch_id),
                )
                sched_rows = cur.fetchall()

                if not sched_rows:
                    return {
                        "work_order": work_order,
                        "batch_id": batch_id,
                        "can_execute": False,
                        "is_running": False,
                    }

                cur.execute(
                    f"""
                    SELECT machine_name
                    FROM {ms4_tbl}
                    WHERE work_order = %s AND batch_id = %s
                    """,
                    (work_order, batch_id),
                )
                done_machines = {r.get("machine_name") for r in cur.fetchall()}

                if running_row:
                    sched_match = next(
                        (
                            s
                            for s in sched_rows
                            if s.get("machine_name") == running_row.get("machine_name")
                        ),
                        None,
                    )
                    raw_end = (
                        sched_match.get("end_time")
                        if sched_match
                        else running_row.get("end_time")
                    )
                    return {
                        "work_order": work_order,
                        "batch_id": batch_id,
                        "can_execute": True,
                        "is_running": True,
                        "machine_name": running_row.get("machine_name"),
                        "start_time": running_row.get("start_time"),
                        "end_time": raw_end,
                        "operator": running_row.get("operator"),
                        "timer": running_row.get("timer"),
                        "status": running_row.get("status"),
                    }

                next_sched = next(
                    (s for s in sched_rows if s.get("machine_name") not in done_machines),
                    None,
                )
                if not next_sched:
                    return {
                        "work_order": work_order,
                        "batch_id": batch_id,
                        "can_execute": False,
                        "is_running": False,
                    }

                return {
                    "work_order": work_order,
                    "batch_id": batch_id,
                    "can_execute": True,
                    "is_running": False,
                    "machine_name": next_sched.get("machine_name"),
                    "start_time": next_sched.get("start_time"),
                    "end_time": next_sched.get("end_time"),
                    "operator": next_sched.get("operator"),
                    "timer": next_sched.get("timer"),
                    "status": next_sched.get("status"),
                }

    def start_manual_machine_tx(
        self,
        work_order: str,
        batch_id: str,
        machine_name: str,
        operator: Optional[str],
        timer: Optional[str],
    ) -> Optional[Dict[str, Any]]:
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                ms2_tbl = self.resolve_table(cur, "master_scheduling2", "master_scheduling_2")
                ms4_tbl = self.resolve_table(cur, "master_scheduling4", "master_scheduling_4")
                mes_tbl = self.resolve_table(cur, "master_mes", "mastermes")

                cur.execute(
                    f"""
                    SELECT *
                    FROM {ms2_tbl}
                    WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                    LIMIT 1
                    """,
                    (work_order, batch_id, machine_name),
                )
                sched = cur.fetchone()
                if not sched:
                    return None

                ms4_cols = self.get_table_columns(cur, ms4_tbl)
                mes_cols = self.get_table_columns(cur, mes_tbl)
                end_val = sched.get("end_time")
                timer_val = timer if timer is not None else sched.get("timer")
                size_val = sched.get("batch_size")
                op_val = operator if operator is not None else sched.get("operator")

                cur.execute(
                    f"""
                    SELECT 1
                    FROM {ms4_tbl}
                    WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                    LIMIT 1
                    """,
                    (work_order, batch_id, machine_name),
                )
                if cur.fetchone():
                    cur.execute(
                        f"""
                        UPDATE {ms4_tbl}
                        SET start_time = %s, status = %s
                        WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                        """,
                        (now_str, "running", work_order, batch_id, machine_name),
                    )
                else:
                    ms4_map: Dict[str, Any] = {
                        "work_order": work_order,
                        "batch_id": batch_id,
                        "batch_size": size_val,
                        "batch_quantity": sched.get("batch_quantity"),
                        "product_name": sched.get("product_name"),
                        "machine_name": machine_name,
                        "operator": op_val,
                        "start_time": now_str,
                        "timer": timer_val,
                        "end_time": end_val,
                        "status": "running",
                        "product_id": sched.get("product_id"),
                        "shift": sched.get("shift"),
                    }
                    valid_ms4 = [c for c in ms4_map.keys() if c in ms4_cols]
                    cur.execute(
                        f"""
                        INSERT INTO {ms4_tbl} ({", ".join(valid_ms4)})
                        VALUES ({", ".join(["%s"] * len(valid_ms4))})
                        """,
                        tuple(ms4_map[c] for c in valid_ms4),
                    )

                cur.execute(
                    f"""
                    SELECT 1
                    FROM {mes_tbl}
                    WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                    LIMIT 1
                    """,
                    (work_order, batch_id, machine_name),
                )
                if cur.fetchone():
                    cur.execute(
                        f"""
                        UPDATE {mes_tbl}
                        SET start_time = %s, status = %s
                        WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                        """,
                        (now_str, "running", work_order, batch_id, machine_name),
                    )
                else:
                    mes_map: Dict[str, Any] = {
                        "work_order": work_order,
                        "batch_id": batch_id,
                        "batch_size": size_val,
                        "batch_quantity": sched.get("batch_quantity"),
                        "product_name": sched.get("product_name"),
                        "machine_name": machine_name,
                        "operator": op_val,
                        "start_time": now_str,
                        "timer": timer_val,
                        "end_time": end_val,
                        "status": "running",
                        "product_id": sched.get("product_id"),
                        "shift": sched.get("shift"),
                    }
                    valid_mes = [c for c in mes_map.keys() if c in mes_cols]
                    cur.execute(
                        f"""
                        INSERT INTO {mes_tbl} ({", ".join(valid_mes)})
                        VALUES ({", ".join(["%s"] * len(valid_mes))})
                        """,
                        tuple(mes_map[c] for c in valid_mes),
                    )

                conn.commit()
                return {
                    "work_order": work_order,
                    "batch_id": batch_id,
                    "machine_name": machine_name,
                    "status": "running",
                    "batch_completed": False,
                    "generated_serials": 0,
                    "message": f"Started machine {machine_name} for batch {batch_id}.",
                }

    def stop_manual_machine_tx(
        self, work_order: str, batch_id: str, machine_name: str
    ) -> Dict[str, Any]:
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                ms2_tbl = self.resolve_table(cur, "master_scheduling2", "master_scheduling_2")
                ms4_tbl = self.resolve_table(cur, "master_scheduling4", "master_scheduling_4")
                mes_tbl = self.resolve_table(cur, "master_mes", "mastermes")
                bo_tbl = self.resolve_table(cur, "batch_orders", "batch_order")
                bo_cols = self.get_table_columns(cur, bo_tbl)

                cur.execute(
                    f"""
                    UPDATE {ms4_tbl}
                    SET end_time = %s, status = %s
                    WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                    """,
                    (now_str, "manually executed", work_order, batch_id, machine_name),
                )
                cur.execute(
                    f"""
                    UPDATE {mes_tbl}
                    SET end_time = %s, status = %s
                    WHERE work_order = %s AND batch_id = %s AND machine_name = %s
                    """,
                    (now_str, "Manually Executed", work_order, batch_id, machine_name),
                )

                cur.execute(
                    f"""
                    SELECT *
                    FROM {ms2_tbl}
                    WHERE work_order = %s AND batch_id = %s
                    ORDER BY start_time ASC, machine_name ASC
                    """,
                    (work_order, batch_id),
                )
                sched_rows = cur.fetchall()
                all_machines = [
                    s.get("machine_name") for s in sched_rows if s.get("machine_name")
                ]

                cur.execute(
                    f"""
                    SELECT machine_name, status
                    FROM {ms4_tbl}
                    WHERE work_order = %s AND batch_id = %s
                    """,
                    (work_order, batch_id),
                )
                completed_machines = {
                    r.get("machine_name")
                    for r in cur.fetchall()
                    if r.get("status")
                    and "manually executed" in str(r.get("status")).lower()
                }
                completed_machines.add(machine_name)

                batch_completed = all(m in completed_machines for m in all_machines)
                generated_serials = 0

                if batch_completed and sched_rows:
                    first_sched = sched_rows[0]
                    generated_serials = self._generate_serials_for_batch(
                        cur=cur,
                        work_order=work_order,
                        batch_id=batch_id,
                        product_id=first_sched.get("product_id"),
                        product_name=first_sched.get("product_name"),
                        qty=first_sched.get("batch_quantity") or 1,
                        batch_size=first_sched.get("batch_size"),
                        start_time=first_sched.get("start_time"),
                        end_time=now_str,
                        shift=first_sched.get("shift"),
                    )
                    if "status" in bo_cols:
                        cur.execute(
                            f"""
                            UPDATE {bo_tbl}
                            SET status = %s
                            WHERE work_order = %s AND batch_id = %s
                            """,
                            ("Manually Executed", work_order, batch_id),
                        )

                conn.commit()

                msg = f"Stopped machine {machine_name} for batch {batch_id}."
                if batch_completed:
                    msg += f" Batch completed ({generated_serials} serials generated)."

                return {
                    "work_order": work_order,
                    "batch_id": batch_id,
                    "machine_name": machine_name,
                    "status": "Manually Executed",
                    "batch_completed": batch_completed,
                    "generated_serials": generated_serials,
                    "message": msg,
                }