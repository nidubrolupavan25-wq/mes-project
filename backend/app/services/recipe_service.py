
from psycopg2.extras import RealDictCursor
from psycopg2 import Error

# Reuse existing PostgreSQL connection
# Assumption: connection file is app/config/database.py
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


def fetch_recipes():
    """Original display_recipe.php: list all master products."""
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
    """Products which already have materials and instructions."""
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
    """Original get_products2.php: products without recipe details."""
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
    """Original get_materials.php."""
    return execute_query("""
        SELECT
            material_code AS id,
            material_name AS name
        FROM raw_mat_sup
        ORDER BY material_name
    """)


def fetch_machines():
    """Original get_machines.php."""
    return execute_query("""
        SELECT
            machine_id AS id,
            machine_name AS name
        FROM master_machines
        ORDER BY machine_id
    """)


def fetch_product_details(product_id):
    """Fetch product information from master_products."""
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
    """, (product_id,), fetch="one")


def fetch_recipe_details(product_id):
    """Original get_recipe_details.php."""
    product = fetch_product_details(product_id)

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
    """, (product_id,))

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
    """, (product_id,))

    return {
        "product": product,
        "materials": materials,
        "instructions": instructions
    }


def save_recipe(data):
    """
    Original create_recipe.php workflow:
    Insert material rows and instruction rows.
    Does not create a new master_products record.
    """

    product_id = data.get("product_id")
    product_name = data.get("product_name")
    product_code = data.get("product_code")
    product_type = data.get("product_type")
    product_type_code = data.get("product_type_code")

    if not all([
        product_id,
        product_name,
        product_code,
        product_type,
        product_type_code
    ]):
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

            # Verify selected product
            cursor.execute("""
                SELECT product_id
                FROM master_products
                WHERE product_id = %s
                  AND product_name = %s
            """, (product_id, product_name))

            if not cursor.fetchone():
                raise ValueError("Selected product was not found")

            # Insert recipe materials
            for material in materials:
                material_name = material.get("material_name")
                quantity = material.get("material_quantity")

                if not material_name or quantity is None:
                    raise ValueError("Material name or quantity is missing")

                cursor.execute("""
                    SELECT material_code
                    FROM raw_mat_sup
                    WHERE material_name = %s
                    LIMIT 1
                """, (material_name,))

                material_row = cursor.fetchone()

                if not material_row:
                    raise ValueError(
                        f"Material code not found for {material_name}"
                    )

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
                    product_id,
                    material_name,
                    material_row["material_code"],
                    quantity,
                    product_name,
                    product_code,
                    product_type,
                    product_type_code
                ))

            # Insert recipe instructions
            for instruction in instructions:
                instruction_text = instruction.get("instruction")
                machine_name = instruction.get("machine_name")
                temperature = instruction.get("temperature")
                timer = instruction.get("time")

                if not instruction_text or not machine_name:
                    raise ValueError(
                        "Instruction and machine name are required"
                    )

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
                    product_id,
                    instruction_text,
                    machine_name,
                    temperature,
                    timer,
                    product_name,
                    product_code,
                    product_type,
                    product_type_code
                ))

        conn.commit()

        return {
            "product_id": product_id,
            "product_name": product_name
        }

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def modify_recipe(product_id, data):
    """
    Update existing recipe materials and instructions.
    Replaces the selected product's recipe detail rows
    within one transaction.
    """

    materials = data.get("materials", [])
    instructions = data.get("instructions", [])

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
                    product_type_code
                FROM master_products
                WHERE product_id = %s
            """, (product_id,))

            product = cursor.fetchone()

            if not product:
                return None

            # Delete existing recipe details for this product
            cursor.execute("""
                DELETE FROM recipe_materials
                WHERE product_id = %s
            """, (product_id,))

            cursor.execute("""
                DELETE FROM recipe_instructions
                WHERE product_id = %s
            """, (product_id,))

            # Insert updated materials
            for material in materials:
                material_name = material.get("material_name")
                quantity = material.get(
                    "material_quantity_per_product"
                )

                if not material_name or quantity is None:
                    raise ValueError("Material details are incomplete")

                cursor.execute("""
                    SELECT material_code
                    FROM raw_mat_sup
                    WHERE material_name = %s
                    LIMIT 1
                """, (material_name,))

                material_row = cursor.fetchone()

                if not material_row:
                    raise ValueError(
                        f"Material not found: {material_name}"
                    )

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
                    product_id,
                    material_name,
                    material_row["material_code"],
                    quantity,
                    product["product_name"],
                    product["product_code"],
                    product["product_type"],
                    product["product_type_code"]
                ))

            # Insert updated instructions
            for instruction in instructions:
                instruction_text = instruction.get("instructions")
                machine_name = instruction.get("machine")
                temperature = instruction.get("temperature")
                timer = instruction.get("timer")

                if not instruction_text or not machine_name:
                    raise ValueError(
                        "Instruction and machine are required"
                    )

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
                    product_id,
                    instruction_text,
                    machine_name,
                    temperature,
                    timer,
                    product["product_name"],
                    product["product_code"],
                    product["product_type"],
                    product["product_type_code"]
                ))

        conn.commit()

        return {"product_id": product_id}

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()


def remove_recipe(product_id):
    """
    Follows original PHP delete_recipe.php:
    deletes recipe rows and then master_products row.
    """

    conn = get_db_connection()

    if conn is None:
        raise RuntimeError("Unable to connect to PostgreSQL database")

    try:
        with conn.cursor() as cursor:

            cursor.execute("""
                SELECT product_id
                FROM master_products
                WHERE product_id = %s
            """, (product_id,))

            if not cursor.fetchone():
                return False

            cursor.execute("""
                DELETE FROM recipe_instructions
                WHERE product_id = %s
            """, (product_id,))

            cursor.execute("""
                DELETE FROM recipe_materials
                WHERE product_id = %s
            """, (product_id,))

            cursor.execute("""
                DELETE FROM master_products
                WHERE product_id = %s
            """, (product_id,))

        conn.commit()
        return True

    except Exception:
        conn.rollback()
        raise

    finally:
        conn.close()
