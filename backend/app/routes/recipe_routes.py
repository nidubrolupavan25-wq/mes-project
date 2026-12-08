
from flask import Blueprint

from app.controllers.recipe_controller import (
    get_recipes,
    get_products,
    get_available_products,
    get_materials,
    get_machines,
    get_product_details,
    get_recipe_details,
    create_recipe,
    update_recipe,
    delete_recipe,
)

recipe_bp = Blueprint("recipe", __name__, url_prefix="/api/recipes")

recipe_bp.route("", methods=["GET"])(get_recipes)
recipe_bp.route("/products", methods=["GET"])(get_products)
recipe_bp.route("/products/available", methods=["GET"])(get_available_products)
recipe_bp.route("/materials", methods=["GET"])(get_materials)
recipe_bp.route("/machines", methods=["GET"])(get_machines)

recipe_bp.route("/product/<int:product_id>", methods=["GET"])(get_product_details)
recipe_bp.route("/<int:product_id>", methods=["GET"])(get_recipe_details)

recipe_bp.route("", methods=["POST"])(create_recipe)
recipe_bp.route("/<int:product_id>", methods=["PUT"])(update_recipe)
recipe_bp.route("/<int:product_id>", methods=["DELETE"])(delete_recipe)
