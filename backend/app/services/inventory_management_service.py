from typing import Any, Dict, List, Optional
from app.models.inventory_management_model import InventoryManagementModel


class InventoryManagementValidationError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class InventoryManagementNotFoundError(Exception):
    def __init__(self, message: str, status_code: int = 404):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class InventoryManagementService:
    def __init__(self, model: Optional[InventoryManagementModel] = None):
        self.model = model or InventoryManagementModel()

    @staticmethod
    def to_float(val: Any, default: float = 0.0) -> float:
        if val is None or val == "":
            return default
        try:
            return float(val)
        except (TypeError, ValueError):
            return default

    def get_reorder_alerts(self) -> List[Dict[str, Any]]:
        return self.model.fetch_reorder_alerts()

    def get_raw_materials(self) -> List[Dict[str, Any]]:
        return self.model.fetch_raw_materials()

    def list_supplier_materials(self) -> List[Dict[str, Any]]:
        return self.model.fetch_supplier_materials()

    def create_supplier_material(self, payload: Dict[str, Any]) -> Dict[str, str]:
        supplier_name = str(payload.get("supplier_name") or "").strip()
        material_name = str(payload.get("material_name") or "").strip()
        if not supplier_name or not material_name:
            raise InventoryManagementValidationError(
                "Supplier name and material name are required.", 400
            )

        units_val = str(payload.get("units") or "").strip()
        material_code_val = str(payload.get("material_code") or "").strip()
        storage_unit_val = str(payload.get("storage_unit") or "").strip()
        cost_per_unit_val = self.to_float(payload.get("cost_per_unit"), 0.0)
        reorder_level_val = self.to_float(payload.get("reorder_level"), 0.0)
        current_stock_val = self.to_float(payload.get("current_stock"), 0.0)

        if cost_per_unit_val < 0 or reorder_level_val < 0 or current_stock_val < 0:
            raise InventoryManagementValidationError(
                "Numeric values cannot be negative.", 400
            )

        self.model.insert_supplier_material(
            supplier_name=supplier_name,
            material_name=material_name,
            units_val=units_val,
            material_code_val=material_code_val,
            storage_unit_val=storage_unit_val,
            cost_per_unit_val=cost_per_unit_val,
            reorder_level_val=reorder_level_val,
            current_stock_val=current_stock_val,
        )
        return {"message": "New supplier and material added successfully!"}

    def update_supplier_material(self, payload: Dict[str, Any]) -> Dict[str, str]:
        supplier_name = str(payload.get("supplier_name") or "").strip()
        material_name = str(payload.get("material_name") or "").strip()
        if not supplier_name or not material_name:
            raise InventoryManagementValidationError(
                "Supplier name and material name are required.", 400
            )

        updated = self.model.update_supplier_material(payload, self.to_float)
        if not updated:
            raise InventoryManagementNotFoundError("Record not found.", 404)
        return {"message": "Supplier and material updated successfully!"}

    def delete_supplier_material(self, payload: Dict[str, Any]) -> Dict[str, str]:
        supplier_name = str(payload.get("supplier_name") or "")
        material_name = str(payload.get("material_name") or "")
        deleted = self.model.delete_supplier_material(supplier_name, material_name)
        if not deleted:
            raise InventoryManagementNotFoundError("Record not found.", 404)
        return {"message": "Material deleted successfully!"}

    def add_stock(self, payload: Dict[str, Any]) -> Dict[str, str]:
        material_name = str(payload.get("material_name") or "")
        try:
            quantity = int(payload.get("quantity"))
        except (TypeError, ValueError):
            raise InventoryManagementValidationError(
                "Quantity must be a valid integer.", 400
            )

        if quantity <= 0:
            raise InventoryManagementValidationError(
                "Quantity must be positive.", 400
            )

        updated = self.model.add_stock(material_name, quantity)
        if not updated:
            raise InventoryManagementNotFoundError("Item does not exist.", 404)
        return {"message": "Quantity updated successfully!"}

    def list_warehouses(self) -> List[Dict[str, Any]]:
        return self.model.fetch_warehouses()

    def create_warehouse(self, payload: Dict[str, Any]) -> Dict[str, str]:
        warehouse_name = str(payload.get("warehouse_name") or "").strip()
        if not warehouse_name:
            raise InventoryManagementValidationError(
                "Warehouse name is required.", 400
            )

        try:
            limit_value = int(payload.get("limit_value"))
        except (TypeError, ValueError):
            raise InventoryManagementValidationError(
                "Capacity must be a valid integer.", 400
            )

        if limit_value <= 0:
            raise InventoryManagementValidationError(
                "Capacity must be positive.", 400
            )

        self.model.insert_warehouse(warehouse_name, limit_value)
        return {"message": "New warehouse created successfully!"}

    def list_products(self) -> List[Dict[str, Any]]:
        return self.model.fetch_products()

    def list_work_orders_by_product(self, product_name: str) -> List[Dict[str, Any]]:
        return self.model.fetch_work_orders_by_product(product_name)

    def list_batches_by_work_order(self, work_order: str) -> List[Dict[str, Any]]:
        return self.model.fetch_batches_by_work_order(work_order)

    def get_production_details(
        self,
        batch_id: Optional[str] = None,
        work_order: Optional[str] = None,
        prod_serial_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        return self.model.fetch_production_details(
            batch_id=batch_id,
            work_order=work_order,
            prod_serial_id=prod_serial_id,
        )

    def get_delivery_work_orders(self) -> List[Any]:
        return self.model.fetch_delivery_work_orders()

    def get_delivery_details(self, order_id: str) -> Dict[str, Any]:
        details = self.model.fetch_delivery_details(order_id)
        if not details:
            raise InventoryManagementNotFoundError(
                f"No order found for Work Order {order_id}", 404
            )
        return details