from flask import Blueprint
from app.controllers.inventory_management_controller import InventoryManagementController

inventory_bp = Blueprint(
    "inventory_management",
    __name__,
    url_prefix="/api/inventory",
)

controller = InventoryManagementController()


@inventory_bp.get("/reorder-alerts")
def get_reorder_alerts():
    return controller.get_reorder_alerts()


@inventory_bp.get("/raw-materials")
def get_raw_materials():
    return controller.get_raw_materials()


@inventory_bp.get("/supplier-materials")
def list_supplier_materials():
    return controller.list_supplier_materials()


@inventory_bp.post("/supplier-materials")
def create_supplier_material():
    return controller.create_supplier_material()


@inventory_bp.put("/supplier-materials")
def update_supplier_material():
    return controller.update_supplier_material()


@inventory_bp.delete("/supplier-materials")
def delete_supplier_material():
    return controller.delete_supplier_material()


@inventory_bp.post("/add-stock")
def add_stock():
    return controller.add_stock()


@inventory_bp.get("/warehouses")
def list_warehouses():
    return controller.list_warehouses()


@inventory_bp.post("/warehouses")
def create_warehouse():
    return controller.create_warehouse()


@inventory_bp.get("/products")
def list_products():
    return controller.list_products()


@inventory_bp.get("/work-orders")
def list_work_orders_by_product():
    return controller.list_work_orders_by_product()


@inventory_bp.get("/batches")
def list_batches_by_work_order():
    return controller.list_batches_by_work_order()


@inventory_bp.get("/production")
def get_production_details():
    return controller.get_production_details()


@inventory_bp.get("/delivery-work-orders")
def get_delivery_work_orders():
    return controller.get_delivery_work_orders()


@inventory_bp.get("/delivery")
def get_delivery_details():
    return controller.get_delivery_details()


def register_inventory_routes(app):
    app.register_blueprint(inventory_bp)