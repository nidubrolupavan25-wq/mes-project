from typing import Any, Callable, Dict, Optional, Tuple
from flask import jsonify, request
from app.services.inventory_management_service import (
    InventoryManagementNotFoundError,
    InventoryManagementService,
    InventoryManagementValidationError,
)


class InventoryManagementController:
    def __init__(self, service: Optional[InventoryManagementService] = None):
        self.service = service or InventoryManagementService()

    @staticmethod
    def _json_body() -> Dict[str, Any]:
        data = request.get_json(silent=True)
        return data if isinstance(data, dict) else {}

    def _handle(
        self, fn: Callable[[], Any], success_status: int = 200
    ) -> Tuple[Any, int]:
        try:
            result = fn()
            return jsonify(result), success_status
        except InventoryManagementValidationError as exc:
            return jsonify({"detail": exc.message}), exc.status_code
        except InventoryManagementNotFoundError as exc:
            return jsonify({"detail": exc.message}), exc.status_code
        except Exception as exc:
            return jsonify({"detail": f"DB error: {exc}"}), 500

    def get_reorder_alerts(self):
        return self._handle(self.service.get_reorder_alerts)

    def get_raw_materials(self):
        return self._handle(self.service.get_raw_materials)

    def list_supplier_materials(self):
        return self._handle(self.service.list_supplier_materials)

    def create_supplier_material(self):
        payload = self._json_body()
        return self._handle(
            lambda: self.service.create_supplier_material(payload), 200
        )

    def update_supplier_material(self):
        payload = self._json_body()
        return self._handle(
            lambda: self.service.update_supplier_material(payload), 200
        )

    def delete_supplier_material(self):
        payload = self._json_body()
        return self._handle(
            lambda: self.service.delete_supplier_material(payload), 200
        )

    def add_stock(self):
        payload = self._json_body()
        return self._handle(lambda: self.service.add_stock(payload), 200)

    def list_warehouses(self):
        return self._handle(self.service.list_warehouses)

    def create_warehouse(self):
        payload = self._json_body()
        return self._handle(lambda: self.service.create_warehouse(payload), 200)

    def list_products(self):
        return self._handle(self.service.list_products)

    def list_work_orders_by_product(self):
        product_name = request.args.get("product_name", "")
        if not product_name:
            return (
                jsonify({"detail": "Query parameter 'product_name' is required."}),
                400,
            )
        return self._handle(
            lambda: self.service.list_work_orders_by_product(product_name)
        )

    def list_batches_by_work_order(self):
        work_order = request.args.get("work_order", "")
        if not work_order:
            return (
                jsonify({"detail": "Query parameter 'work_order' is required."}),
                400,
            )
        return self._handle(
            lambda: self.service.list_batches_by_work_order(work_order)
        )

    def get_production_details(self):
        batch_id = request.args.get("batch_id")
        work_order = request.args.get("work_order")
        prod_serial_id = request.args.get("prod_serial_id")
        return self._handle(
            lambda: self.service.get_production_details(
                batch_id=batch_id,
                work_order=work_order,
                prod_serial_id=prod_serial_id,
            )
        )

    def get_delivery_work_orders(self):
        return self._handle(self.service.get_delivery_work_orders)

    def get_delivery_details(self):
        order_id = request.args.get("order_id", "")
        if not order_id:
            return (
                jsonify({"detail": "Query parameter 'order_id' is required."}),
                400,
            )
        return self._handle(lambda: self.service.get_delivery_details(order_id))