from psycopg2.extras import RealDictCursor

from app.config.database import get_db_connection


def execute_query(query, params=None, fetch="all"):
    """Execute a PostgreSQL query using the existing connection."""
    conn = get_db_connection()

    if conn is None:
        raise RuntimeError("Unable to connect to PostgreSQL database")

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute(query, params or ())

            if fetch == "one":
                result = cursor.fetchone()
            elif fetch == "none":
                result = None
            else:
                result = cursor.fetchall()

        if fetch == "none":
            conn.commit()

        return result

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def _to_list(value):
    if value is None:
        return []
    if isinstance(value, list):
        return value
    return [value]


def _normalize_update_materials(data):
    raw_materials = data.get("materials")
    if isinstance(raw_materials, list) and len(raw_materials) > 0 and isinstance(raw_materials[0], dict):
        return [
            {
                "material_name": (m.get("material_name") or m.get("name") or "").strip(),
                "material_code": (m.get("material_code") or m.get("code") or "").strip(),
                "material_quantity_per_product": (
                    m.get("material_quantity_per_product")
                    if m.get("material_quantity_per_product") is not None
                    else m.get("material_quantity")
                ),
            }
            for m in raw_materials
        ]

    names = _to_list(data.get("material_name"))
    codes = _to_list(data.get("material_code"))
    quantities = (
        _to_list(data.get("material_quantity_per_product"))
        if data.get("material_quantity_per_product") is not None
        else _to_list(data.get("material_quantity"))
    )

    items = []
    for i, name in enumerate(names):
        items.append({
            "material_name": str(name).strip() if name is not None else "",
            "material_code": str(codes[i]).strip() if i < len(codes) and codes[i] is not None else "",
            "material_quantity_per_product": quantities[i] if i < len(quantities) else None,
        })
    return items


def _normalize_update_instructions(data):
    raw_instructions = data.get("instructions")
    if isinstance(raw_instructions, list) and len(raw_instructions) > 0 and isinstance(raw_instructions[0], dict):
        return [
            {
                "instructions": (inst.get("instructions") or inst.get("instruction") or "").strip(),
                "machine": (inst.get("machine") or inst.get("machine_name") or "").strip(),
                "temperature": inst.get("temperature"),
                "timer": inst.get("timer") if inst.get("timer") is not None else inst.get("time"),
            }
            for inst in raw_instructions
        ]

    raw_inst = data.get("instructions") if isinstance(data.get("instructions"), list) else data.get("instruction")
    inst_list = _to_list(raw_inst)
    machines = _to_list(data.get("machine") if data.get("machine") is not None else data.get("machine_name"))
    temps = _to_list(data.get("temperature"))
    timers = _to_list(data.get("timer") if data.get("timer") is not None else data.get("time"))

    items = []
    for i, text in enumerate(inst_list):
        items.append({
            "instructions": str(text).strip() if text is not None else "",
            "machine": str(machines[i]).strip() if i < len(machines) and machines[i] is not None else "",
            "temperature": temps[i] if i < len(temps) else None,
            "timer": timers[i] if i < len(timers) else None,
        })
    return items


def fetch_recipes():
    return execute_query("""
        SELECT
            product_id,
            product_name,
            product_code,
            product_type,
            product_type_code,
            product_quantity,
            product_measures,
            model
        FROM master_products
        ORDER BY product_id
    """)


def fetch_products():
    return execute_query("""
        SELECT mp.product_id, mp.product_name
        FROM master_products mp
        WHERE EXISTS (
            SELECT 1
            FROM recipe_instructions ri
            WHERE ri.product_id = mp.product_id
              AND ri.product_name = mp.product_name
        )
        AND EXISTS (
            SELECT 1
            FROM recipe_materials rm
            WHERE rm.product_id = mp.product_id
              AND rm.product_name = mp.product_name
        )
        GROUP BY mp.product_id, mp.product_name
        ORDER BY mp.product_id
    """)


def fetch_available_products():
    return execute_query("""
        SELECT mp.product_id, mp.product_name
        FROM master_products mp
        WHERE NOT EXISTS (
            SELECT 1
            FROM recipe_instructions ri
            WHERE ri.product_id = mp.product_id
              AND ri.product_name = mp.product_name
        )
        AND NOT EXISTS (
            SELECT 1
            FROM recipe_materials rm
            WHERE rm.product_id = mp.product_id
              AND rm.product_name = mp.product_name
        )
        ORDER BY mp.product_id
    """)


def fetch_materials():
    return execute_query("""
        SELECT
            material_code AS id,
            material_name AS name
        FROM raw_mat_sup
        ORDER BY material_name
    """)


def fetch_machines():
    return execute_query("""
        SELECT
            machine_id AS id,
            machine_name AS name
        FROM master_machines
        ORDER BY machine_id
    """)


def fetch_product_details(product_id):
    return execute_query("""
        SELECT
            product_id,
            product_name,
            product_code,
            product_type,
            product_type_code,
            product_quantity,
            product_measures,
            model
        FROM master_products
        WHERE product_id = %s
    """, (int(product_id),), fetch="one")


def fetch_recipe_details(product_id):
    pid = int(product_id)
    product = fetch_product_details(pid)
    if not product:
        return None

    materials = execute_query("""
        SELECT
            id,
            product_id,
            material_name,
            material_code,
            material_quantity_per_product,
            product_name,
            product_code,
            product_type,
            product_type_code
        FROM recipe_materials
        WHERE product_id = %s
        ORDER BY id
    """, (pid,))

    instructions = execute_query("""
        SELECT
            id,
            product_id,
            instructions,
            machine,
            temperature,
            timer,
            product_name,
            product_code,
            product_type,
            product_type_code
        FROM recipe_instructions
        WHERE product_id = %s
        ORDER BY id
    """, (pid,))

    return {
        "product": product,
        "materials": materials,
        "instructions": instructions,
    }


def save_recipe(data):
    product_id = data.get("product_id")
    product_name = data.get("product_name")
    product_code = data.get("product_code")
    product_type = data.get("product_type")
    product_type_code = data.get("product_type_code")

    if not all([product_id, product_name, product_code, product_type, product_type_code]):
        raise ValueError("Required product details are missing")

    materials = data.get("materials", [])
    instructions = data.get("instructions", [])

    if not materials:
        raise ValueError("At least one material is required")
    if not instructions:
        raise ValueError("At least one instruction is required")

    conn = get_db_connection()
    if conn is None:
        raise RuntimeError("Unable to connect to PostgreSQL database")

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT product_id
                FROM master_products
                WHERE product_id = %s
                  AND product_name = %s
            """, (int(product_id), product_name))

            if not cursor.fetchone():
                raise ValueError("Selected product was not found")

            for material in materials:
                material_name = material.get("material_name")
                quantity = material.get("material_quantity")

                if not material_name or quantity is None or str(quantity).strip() == "":
                    raise ValueError("Material name or quantity is missing")

                cursor.execute("""
                    SELECT material_code
                    FROM raw_mat_sup
                    WHERE material_name = %s
                    LIMIT 1
                """, (material_name,))
                material_row = cursor.fetchone()
                if not material_row:
                    raise ValueError(f"Material code not found for {material_name}")

                cursor.execute("""
                    INSERT INTO recipe_materials (
                        product_id,
                        material_name,
                        material_code,
                        material_quantity_per_product,
                        product_name,
                        product_code,
                        product_type,
                        product_type_code
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    int(product_id),
                    material_name,
                    material_row["material_code"],
                    float(quantity),
                    product_name,
                    product_code,
                    product_type,
                    product_type_code,
                ))

            for instruction in instructions:
                instruction_text = instruction.get("instruction")
                machine_name = instruction.get("machine_name")
                temperature = instruction.get("temperature")
                timer = instruction.get("time")

                if not instruction_text or not machine_name:
                    raise ValueError("Instruction and machine name are required")

                cursor.execute("""
                    INSERT INTO recipe_instructions (
                        product_id,
                        instructions,
                        machine,
                        temperature,
                        timer,
                        product_name,
                        product_code,
                        product_type,
                        product_type_code
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    int(product_id),
                    instruction_text,
                    machine_name,
                    temperature,
                    timer,
                    product_name,
                    product_code,
                    product_type,
                    product_type_code,
                ))

        conn.commit()
        return {"product_id": int(product_id), "product_name": product_name}

    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def modify_recipe(product_id, data):
    """Update product, materials, and instructions in a single transaction."""
    pid = int(product_id)
    materials = _normalize_update_materials(data)
    instructions = _normalize_update_instructions(data)

    if not materials:
        raise ValueError("At least one material is required")
    if not instructions:
        raise ValueError("At least one instruction is required")

    conn = get_db_connection()
    if conn is None:
        raise RuntimeError("Unable to connect to PostgreSQL database")

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT
                    product_id,
                    product_name,
                    product_code,
                    product_type,
                    product_type_code,
                    product_quantity
                FROM master_products
                WHERE product_id = %s
            """, (pid,))

            product = cursor.fetchone()
            if not product:
                return None

            raw_name = data.get("product_name")
            updated_product_name = (
                str(raw_name).strip()
                if raw_name is not None and str(raw_name).strip() != ""
                else product["product_name"]
            )

            raw_qty = data.get("product_quantity")
            if raw_qty is not None and str(raw_qty).strip() != "":
                updated_quantity = float(raw_qty)
            else:
                updated_quantity = product["product_quantity"]

            cursor.execute("""
                UPDATE master_products
                SET product_name = %s,
                    product_quantity = %s
                WHERE product_id = %s
            """, (updated_product_name, updated_quantity, pid))

            cursor.execute("""
                DELETE FROM recipe_materials
                WHERE product_id = %s
            """, (pid,))

            cursor.execute("""
                DELETE FROM recipe_instructions
                WHERE product_id = %s
            """, (pid,))

            for material in materials:
                material_name = material.get("material_name")
                quantity = material.get("material_quantity_per_product")

                if not material_name or quantity is None or str(quantity).strip() == "":
                    raise ValueError("Material details are incomplete")

                cursor.execute("""
                    SELECT material_code
                    FROM raw_mat_sup
                    WHERE material_name = %s
                    LIMIT 1
                """, (material_name,))
                material_row = cursor.fetchone()

                material_code = (
                    material_row["material_code"]
                    if material_row
                    else material.get("material_code")
                )

                if not material_code:
                    raise ValueError(f"Material code not found for {material_name}")

                cursor.execute("""
                    INSERT INTO recipe_materials (
                        product_id,
                        material_name,
                        material_code,
                        material_quantity_per_product,
                        product_name,
                        product_code,
                        product_type,
                        product_type_code
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    pid,
                    material_name,
                    material_code,
                    float(quantity),
                    updated_product_name,
                    product["product_code"],
                    product["product_type"],
                    product["product_type_code"],
                ))

            for instruction in instructions:
                instruction_text = instruction.get("instructions")
                machine_name = instruction.get("machine")
                temperature = instruction.get("temperature")
                timer = instruction.get("timer")

                if not instruction_text or not machine_name:
                    raise ValueError("Instruction and machine are required")

                cursor.execute("""
                    INSERT INTO recipe_instructions (
                        product_id,
                        instructions,
                        machine,
                        temperature,
                        timer,
                        product_name,
                        product_code,
                        product_type,
                        product_type_code
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    pid,
                    instruction_text,
                    machine_name,
                    temperature,
                    timer,
                    updated_product_name,
                    product["product_code"],
                    product["product_type"],
                    product["product_type_code"],
                ))

        conn.commit()
        return {
            "product_id": pid,
            "product_name": updated_product_name,
            "product_quantity": updated_quantity,
        }

    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def remove_recipe(product_id):
    pid = int(product_id)
    conn = get_db_connection()
    if conn is None:
        raise RuntimeError("Unable to connect to PostgreSQL database")

    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT product_id
                FROM master_products
                WHERE product_id = %s
            """, (pid,))

            if not cursor.fetchone():
                return False

            cursor.execute("DELETE FROM recipe_instructions WHERE product_id = %s", (pid,))
            cursor.execute("DELETE FROM recipe_materials WHERE product_id = %s", (pid,))
            cursor.execute("DELETE FROM master_products WHERE product_id = %s", (pid,))

        conn.commit()
        return True

    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()