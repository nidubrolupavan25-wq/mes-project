
import json

from flask import request, jsonify

from app.services.recipe_service import (
    fetch_recipes,
    fetch_products,
    fetch_available_products,
    fetch_materials,
    fetch_machines,
    fetch_product_details,
    fetch_recipe_details,
    save_recipe,
    modify_recipe,
    remove_recipe,
)


# Common response handler
def handle_result(service_function, *args):
    try:
        result = service_function(*args)

        if result is None:
            return jsonify({
                "success": False,
                "message": "Record not found"
            }), 404

        return jsonify({
            "success": True,
            "data": result
        }), 200

    except Exception as error:
        print("Recipe API Error:", error)

        return jsonify({
            "success": False,
            "message": "Recipe operation failed",
            "error": str(error)
        }), 500


# 1. Get all recipes
def get_recipes():
    return handle_result(fetch_recipes)


# 2. Get products
def get_products():
    return handle_result(fetch_products)


# 3. Get available products
def get_available_products():
    return handle_result(fetch_available_products)


# 4. Get materials
def get_materials():
    return handle_result(fetch_materials)


# 5. Get machines
def get_machines():
    return handle_result(fetch_machines)


# 6. Get product details
def get_product_details(product_id):
    return handle_result(fetch_product_details, product_id)


# 7. Get recipe details
def get_recipe_details(product_id):
    return handle_result(fetch_recipe_details, product_id)


# 8. Create recipe
def create_recipe():
    try:
        if request.is_json:
            data = request.get_json(silent=True) or {}

            # Support JSON strings as well as arrays
            for key in ("materials", "instructions"):
                if isinstance(data.get(key), str):
                    data[key] = json.loads(data[key])

        else:
            form = request.form

            material_names = (
                form.getlist("material_name[]")
                or form.getlist("material_name")
            )

            material_quantities = (
                form.getlist("material_quantity[]")
                or form.getlist("material_quantity")
            )

            instruction_list = (
                form.getlist("instruction[]")
                or form.getlist("instruction")
            )

            machine_names = (
                form.getlist("machine_name[]")
                or form.getlist("machine_name")
            )

            temperatures = (
                form.getlist("temperature[]")
                or form.getlist("temperature")
            )

            times = (
                form.getlist("time[]")
                or form.getlist("time")
            )

            if not (
                len(material_names) == len(material_quantities)
            ):
                return jsonify({
                    "success": False,
                    "message": "Material details are incomplete"
                }), 400

            if not (
                len(instruction_list)
                == len(machine_names)
                == len(temperatures)
                == len(times)
            ):
                return jsonify({
                    "success": False,
                    "message": "Instruction details are incomplete"
                }), 400

            data = {
                "product_id": form.get("product_id"),
                "product_name": form.get("product_name"),
                "product_code": form.get("product_code"),
                "product_type": form.get("product_type"),
                "product_type_code": form.get("product_type_code"),

                "materials": [
                    {
                        "material_name": name,
                        "material_quantity": quantity
                    }
                    for name, quantity in zip(
                        material_names,
                        material_quantities
                    )
                ],

                "instructions": [
                    {
                        "instruction": instruction,
                        "machine_name": machine,
                        "temperature": temperature,
                        "time": timer
                    }
                    for instruction, machine, temperature, timer
                    in zip(
                        instruction_list,
                        machine_names,
                        temperatures,
                        times
                    )
                ]
            }

        result = save_recipe(data)

        return jsonify({
            "success": True,
            "message": "Recipe created successfully",
            "data": result
        }), 201

    except (ValueError, json.JSONDecodeError) as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except Exception as error:
        print("Create Recipe Error:", error)

        return jsonify({
            "success": False,
            "message": "Unable to create recipe",
            "error": str(error)
        }), 500


# 9. Update recipe
def update_recipe(product_id):
    try:
        data = request.get_json(silent=True) or {}

        result = modify_recipe(product_id, data)

        if result is None:
            return jsonify({
                "success": False,
                "message": "Recipe not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Recipe updated successfully",
            "data": result
        }), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except Exception as error:
        print("Update Recipe Error:", error)

        return jsonify({
            "success": False,
            "message": "Unable to update recipe",
            "error": str(error)
        }), 500


# 10. Delete recipe
def delete_recipe(product_id):
    try:
        result = remove_recipe(product_id)

        if not result:
            return jsonify({
                "success": False,
                "message": "Recipe not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Recipe deleted successfully"
        }), 200

    except Exception as error:
        print("Delete Recipe Error:", error)

        return jsonify({
            "success": False,
            "message": "Unable to delete recipe",
            "error": str(error)
        }), 500
