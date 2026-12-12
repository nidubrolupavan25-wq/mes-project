import os
import re
from typing import Any, Dict, List, Optional
from dotenv import load_dotenv
import psycopg
from psycopg.rows import dict_row

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")


class InventoryManagementModel:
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

    @staticmethod
    def get_required_columns(cur, table_name: str) -> List[Dict[str, Any]]:
        cur.execute(
            """
            SELECT
                column_name,
                data_type,
                column_default,
                is_identity
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = %s
              AND is_nullable = 'NO'
            ORDER BY ordinal_position ASC
            """,
            (table_name,),
        )
        return cur.fetchall()

    @staticmethod
    def build_default_for_column(
        col_name: str,
        data_type: str,
        supplier_name: str,
        material_name: str,
        material_code: str,
        cost_per_unit: float,
        reorder_level: float,
        current_stock: float,
    ) -> Any:
        if col_name == "supplier_name":
            return supplier_name
        if col_name == "material_name":
            return material_name
        if col_name == "material_code":
            if material_code:
                return material_code
            slug = (
                re.sub(r"[^A-Za-z0-9]+", "_", material_name.strip().upper()).strip("_")
                or "MAT"
            )
            return f"{slug[:12]}_{abs(hash(f'{supplier_name}:{material_name}')) % 10000:04d}"
        if col_name in ("cost_per_unit", "cost_gram"):
            return cost_per_unit
        if col_name == "reorder_level":
            return reorder_level
        if col_name == "current_stock":
            return current_stock

        dt = (data_type or "").lower()
        if any(
            k in dt
            for k in ["int", "serial", "numeric", "decimal", "real", "double"]
        ):
            return 0
        if "bool" in dt:
            return False
        if "date" in dt or "timestamp" in dt:
            return None
        return ""

    def fetch_reorder_alerts(self) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT material_name, current_stock, reorder_level
                    FROM raw_mat_sup
                    WHERE COALESCE(current_stock, 0) <= COALESCE(reorder_level, 0)
                    """
                )
                return cur.fetchall()

    def fetch_raw_materials(self) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cols = self.get_table_columns(cur, "raw_mat_sup")
                stock_col = (
                    "current_stock" if "current_stock" in cols else "NULL AS current_stock"
                )
                reorder_col = (
                    "reorder_level" if "reorder_level" in cols else "NULL AS reorder_level"
                )
                supplier_col = (
                    "supplier_name" if "supplier_name" in cols else "NULL AS supplier_name"
                )
                cur.execute(
                    f"""
                    SELECT material_name, {stock_col}, {reorder_col}, {supplier_col}
                    FROM raw_mat_sup
                    ORDER BY material_name ASC
                    """
                )
                return cur.fetchall()

    def fetch_supplier_materials(self) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cols = self.get_table_columns(cur, "raw_mat_sup")
                select_parts: List[str] = []
                if "id" in cols:
                    select_parts.append("id")
                select_parts.append("supplier_name")
                select_parts.append("material_name")

                if "units" in cols:
                    select_parts.append("units")
                elif "unit" in cols:
                    select_parts.append("unit AS units")
                else:
                    select_parts.append("'' AS units")

                if "cost_per_unit" in cols:
                    select_parts.append("cost_per_unit")
                elif "cost_gram" in cols:
                    select_parts.append("cost_gram AS cost_per_unit")
                else:
                    select_parts.append("0 AS cost_per_unit")

                if "reorder_level" in cols:
                    select_parts.append("reorder_level")
                else:
                    select_parts.append("0 AS reorder_level")

                if "material_code" in cols:
                    select_parts.append("material_code")
                else:
                    select_parts.append("'' AS material_code")

                if "storage_unit" in cols:
                    select_parts.append("storage_unit")
                elif "warehouse_name" in cols:
                    select_parts.append("warehouse_name AS storage_unit")
                else:
                    select_parts.append("'' AS storage_unit")

                if "current_stock" in cols:
                    select_parts.append("current_stock")
                else:
                    select_parts.append("0 AS current_stock")

                cur.execute(
                    f"""
                    SELECT {", ".join(select_parts)}
                    FROM raw_mat_sup
                    ORDER BY supplier_name ASC, material_name ASC
                    """
                )
                return cur.fetchall()

    def insert_supplier_material(
        self,
        supplier_name: str,
        material_name: str,
        units_val: str,
        material_code_val: str,
        storage_unit_val: str,
        cost_per_unit_val: float,
        reorder_level_val: float,
        current_stock_val: float,
    ) -> None:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                all_cols = self.get_table_columns(cur, "raw_mat_sup")
                required_cols = self.get_required_columns(cur, "raw_mat_sup")

                insert_map: Dict[str, Any] = {
                    "supplier_name": supplier_name,
                    "material_name": material_name,
                }

                if "units" in all_cols:
                    insert_map["units"] = units_val
                elif "unit" in all_cols:
                    insert_map["unit"] = units_val

                if "cost_per_unit" in all_cols:
                    insert_map["cost_per_unit"] = cost_per_unit_val
                if "cost_gram" in all_cols and "cost_gram" not in insert_map:
                    insert_map["cost_gram"] = cost_per_unit_val

                if "reorder_level" in all_cols:
                    insert_map["reorder_level"] = reorder_level_val

                if "material_code" in all_cols:
                    insert_map["material_code"] = material_code_val

                if "storage_unit" in all_cols:
                    insert_map["storage_unit"] = storage_unit_val
                elif "warehouse_name" in all_cols:
                    insert_map["warehouse_name"] = storage_unit_val

                if "current_stock" in all_cols:
                    insert_map["current_stock"] = current_stock_val

                for req in required_cols:
                    col_name = req["column_name"]
                    has_default = req.get("column_default") is not None
                    is_identity = (req.get("is_identity") or "").upper() == "YES"
                    if has_default or is_identity:
                        continue
                    if col_name not in insert_map or (
                        col_name == "material_code"
                        and not str(insert_map["material_code"]).strip()
                    ):
                        val = self.build_default_for_column(
                            col_name=col_name,
                            data_type=req.get("data_type") or "",
                            supplier_name=supplier_name,
                            material_name=material_name,
                            material_code=material_code_val,
                            cost_per_unit=cost_per_unit_val,
                            reorder_level=reorder_level_val,
                            current_stock=current_stock_val,
                        )
                        if val is not None:
                            insert_map[col_name] = val

                insert_cols = list(insert_map.keys())
                insert_vals = [insert_map[c] for c in insert_cols]
                placeholders = ", ".join(["%s"] * len(insert_cols))
                col_list = ", ".join(insert_cols)

                cur.execute(
                    f"INSERT INTO raw_mat_sup ({col_list}) VALUES ({placeholders})",
                    tuple(insert_vals),
                )
                conn.commit()

    def update_supplier_material(self, data: Dict[str, Any], to_float_fn) -> bool:
        supplier_name = str(data.get("supplier_name", "")).strip()
        material_name = str(data.get("material_name", "")).strip()
        old_supplier_name = data.get("old_supplier_name")
        old_material_name = data.get("old_material_name")

        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cols = self.get_table_columns(cur, "raw_mat_sup")
                set_clauses = ["supplier_name = %s", "material_name = %s"]
                params: List[Any] = [supplier_name, material_name]

                if data.get("units") is not None:
                    u_val = str(data["units"]).strip()
                    if "units" in cols:
                        set_clauses.append("units = %s")
                        params.append(u_val)
                    elif "unit" in cols:
                        set_clauses.append("unit = %s")
                        params.append(u_val)

                if data.get("cost_per_unit") is not None:
                    c_val = to_float_fn(data["cost_per_unit"], 0.0)
                    if "cost_per_unit" in cols:
                        set_clauses.append("cost_per_unit = %s")
                        params.append(c_val)
                    if "cost_gram" in cols:
                        set_clauses.append("cost_gram = %s")
                        params.append(c_val)

                if data.get("reorder_level") is not None and "reorder_level" in cols:
                    set_clauses.append("reorder_level = %s")
                    params.append(to_float_fn(data["reorder_level"], 0.0))

                if data.get("material_code") is not None and "material_code" in cols:
                    set_clauses.append("material_code = %s")
                    params.append(str(data["material_code"]).strip())

                if data.get("storage_unit") is not None:
                    s_val = str(data["storage_unit"]).strip()
                    if "storage_unit" in cols:
                        set_clauses.append("storage_unit = %s")
                        params.append(s_val)
                    elif "warehouse_name" in cols:
                        set_clauses.append("warehouse_name = %s")
                        params.append(s_val)

                if data.get("current_stock") is not None and "current_stock" in cols:
                    set_clauses.append("current_stock = %s")
                    params.append(to_float_fn(data["current_stock"], 0.0))

                params.extend([old_supplier_name, old_material_name])
                cur.execute(
                    f"""
                    UPDATE raw_mat_sup
                    SET {", ".join(set_clauses)}
                    WHERE supplier_name = %s AND material_name = %s
                    """,
                    tuple(params),
                )
                updated = cur.rowcount > 0
                conn.commit()
                return updated

    def delete_supplier_material(self, supplier_name: str, material_name: str) -> bool:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    DELETE FROM raw_mat_sup
                    WHERE supplier_name = %s AND material_name = %s
                    """,
                    (supplier_name, material_name),
                )
                deleted = cur.rowcount > 0
                conn.commit()
                return deleted

    def add_stock(self, material_name: str, quantity: int) -> bool:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT current_stock FROM raw_mat_sup WHERE material_name = %s",
                    (material_name,),
                )
                row = cur.fetchone()
                if not row:
                    return False

                cur.execute(
                    """
                    UPDATE raw_mat_sup
                    SET current_stock = COALESCE(current_stock, 0) + %s
                    WHERE material_name = %s
                    """,
                    (quantity, material_name),
                )
                conn.commit()
                return True

    def fetch_warehouses(self) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cols = self.get_table_columns(cur, "warehouse")
                if not cols:
                    return []
                name_col = "warehouse_name" if "warehouse_name" in cols else "name"
                cap_col = "limit_value" if "limit_value" in cols else "capacity"
                if cap_col in cols:
                    cur.execute(
                        f"""
                        SELECT {name_col} AS warehouse_name, {cap_col} AS limit_value
                        FROM warehouse
                        ORDER BY {name_col} ASC
                        """
                    )
                else:
                    cur.execute(
                        f"""
                        SELECT {name_col} AS warehouse_name, NULL AS limit_value
                        FROM warehouse
                        ORDER BY {name_col} ASC
                        """
                    )
                return cur.fetchall()

    def insert_warehouse(self, warehouse_name: str, limit_value: int) -> None:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cols = self.get_table_columns(cur, "warehouse")
                if not cols:
                    raise RuntimeError("Table 'warehouse' does not exist in database.")
                name_col = "warehouse_name" if "warehouse_name" in cols else "name"
                cap_col = "limit_value" if "limit_value" in cols else "capacity"
                cur.execute(
                    f"""
                    INSERT INTO warehouse ({name_col}, {cap_col})
                    VALUES (%s, %s)
                    """,
                    (warehouse_name.strip(), limit_value),
                )
                conn.commit()

    def fetch_products(self) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT DISTINCT product_name
                    FROM master_products
                    WHERE product_name IS NOT NULL
                    ORDER BY product_name ASC
                    """
                )
                return cur.fetchall()

    def fetch_work_orders_by_product(self, product_name: str) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cols = self.get_table_columns(cur, "prod_bat_wo_qc")
                if "product_name" in cols:
                    cur.execute(
                        """
                        SELECT DISTINCT work_order
                        FROM prod_bat_wo_qc
                        WHERE product_name = %s AND work_order IS NOT NULL
                        ORDER BY work_order ASC
                        """,
                        (product_name,),
                    )
                    rows = cur.fetchall()
                    if rows:
                        return rows
                cur.execute(
                    "SELECT DISTINCT work_order FROM work_order WHERE work_order IS NOT NULL ORDER BY work_order ASC"
                )
                return cur.fetchall()

    def fetch_batches_by_work_order(self, work_order: str) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cols = self.get_table_columns(cur, "prod_bat_wo_qc")
                if "batch_id" not in cols:
                    return []
                if "work_order" in cols:
                    cur.execute(
                        """
                        SELECT DISTINCT batch_id
                        FROM prod_bat_wo_qc
                        WHERE work_order = %s AND batch_id IS NOT NULL
                        ORDER BY batch_id ASC
                        """,
                        (work_order,),
                    )
                    rows = cur.fetchall()
                    if rows:
                        return rows
                cur.execute(
                    """
                    SELECT DISTINCT batch_id
                    FROM prod_bat_wo_qc
                    WHERE batch_id IS NOT NULL
                    ORDER BY batch_id ASC
                    """
                )
                return cur.fetchall()

    def fetch_production_details(
        self,
        batch_id: Optional[str] = None,
        work_order: Optional[str] = None,
        prod_serial_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cols = self.get_table_columns(cur, "prod_bat_wo_qc")
                serial_ids: List[Any] = []
                if (
                    "prod_serial_id" in cols
                    and batch_id
                    and work_order
                    and "batch_id" in cols
                    and "work_order" in cols
                ):
                    cur.execute(
                        """
                        SELECT DISTINCT prod_serial_id
                        FROM prod_bat_wo_qc
                        WHERE batch_id = %s AND work_order = %s AND prod_serial_id IS NOT NULL
                        """,
                        (batch_id, work_order),
                    )
                    serial_ids = [r["prod_serial_id"] for r in cur.fetchall()]

                if prod_serial_id and "prod_serial_id" in cols:
                    cur.execute(
                        "SELECT * FROM prod_bat_wo_qc WHERE prod_serial_id = %s",
                        (prod_serial_id,),
                    )
                    records = cur.fetchall()
                elif batch_id and "batch_id" in cols:
                    cur.execute(
                        "SELECT * FROM prod_bat_wo_qc WHERE batch_id = %s",
                        (batch_id,),
                    )
                    records = cur.fetchall()
                else:
                    cur.execute("SELECT * FROM prod_bat_wo_qc")
                    records = cur.fetchall()

                return {"records": records, "serial_ids": serial_ids}

    def fetch_delivery_work_orders(self) -> List[Any]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT DISTINCT work_order
                    FROM work_order
                    WHERE work_order IS NOT NULL
                    ORDER BY work_order ASC
                    """
                )
                return [r["work_order"] for r in cur.fetchall()]

    def fetch_delivery_details(self, order_id: str) -> Optional[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT * FROM work_order WHERE work_order = %s",
                    (order_id,),
                )
                order_row: Optional[Dict[str, Any]] = cur.fetchone()
                if not order_row:
                    return None

                ma_cols = self.get_table_columns(cur, "machine_assignments")
                delivery_status = None
                if "delivery_status" in ma_cols and "work_order" in ma_cols:
                    cur.execute(
                        """
                        SELECT delivery_status
                        FROM machine_assignments
                        WHERE work_order = %s
                        LIMIT 1
                        """,
                        (order_id,),
                    )
                    ma_row = cur.fetchone()
                    if ma_row:
                        delivery_status = ma_row.get("delivery_status")

                result = dict(order_row)
                if delivery_status is not None and "delivery_status" not in result:
                    result["delivery_status"] = delivery_status
                return result