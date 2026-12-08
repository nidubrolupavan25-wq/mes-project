
import os

from app import create_app
from app.routes.work_order_routes import work_order_bp
from app.routes.scheduling_routes import scheduling_bp


# Create Flask application
app = create_app()


# Register Work Order API Blueprint
if "work_order" not in app.blueprints:
    app.register_blueprint(work_order_bp)


# Register Scheduling API Blueprint
if "scheduling" not in app.blueprints:
    app.register_blueprint(scheduling_bp)


# Display registered routes for debugging
print("\n========== REGISTERED API ROUTES ==========")

for route in app.url_map.iter_rules():
    if "scheduling" in route.rule or "work-orders" in route.rule:
        print(route.methods, route.rule)

print("============================================\n")


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    debug = os.getenv("FLASK_DEBUG", "false").lower() == "true"

    app.run(
        host="127.0.0.1",
        port=port,
        debug=debug
    )
