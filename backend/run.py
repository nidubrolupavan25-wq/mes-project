import os

from app import create_app
from app.routes.work_order_routes import work_order_bp
from app.routes.scheduling_routes import scheduling_bp
from app.routes.inventory_management_routes import inventory_bp
from app.routes.execution_routes import execution_bp
from app.routes.user_management_routes import user_management_bp, employees_bp
from app.routes.tracking_routes import tracking_bp
from app.routes.machine_routes import machine_bp
from app.routes.shift_routes import shift_bp


app = create_app()

if "work_order" not in app.blueprints:
    app.register_blueprint(work_order_bp)

if "scheduling" not in app.blueprints:
    app.register_blueprint(scheduling_bp)

if "inventory_management" not in app.blueprints:
    app.register_blueprint(inventory_bp)

if "execution" not in app.blueprints:
    app.register_blueprint(execution_bp)

if "user_management" not in app.blueprints:
    app.register_blueprint(user_management_bp)

if employees_bp.name not in app.blueprints:
    app.register_blueprint(employees_bp)

if "tracking" not in app.blueprints:
    app.register_blueprint(tracking_bp)

if machine_bp.name not in app.blueprints:
    app.register_blueprint(machine_bp)

if shift_bp.name not in app.blueprints:
    app.register_blueprint(shift_bp)

print("\n========== REGISTERED API ROUTES ==========")
for route in app.url_map.iter_rules():
    print(route.methods, route.rule)
print("============================================\n")


if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    debug = os.getenv("FLASK_DEBUG", "false").lower() == "true"

    app.run(
        host="0.0.0.0",
        port=port,
        debug=debug,
    )