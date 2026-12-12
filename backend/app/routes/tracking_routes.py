from contextlib import contextmanager
from flask import Blueprint, jsonify, request
from pydantic import ValidationError

from app.controllers.tracking_controller import (
    handle_created_work_order_details,
    handle_created_work_orders,
    handle_executed_work_orders,
    handle_order_by_id,
    handle_overview,
    handle_ready_for_delivery,
    handle_scheduled_work_orders,
    handle_track_by_batch,
    handle_track_by_work_order,
    handle_tracker_options,
)
from app.services.tracking_service import SessionLocal, TrackingServiceError

tracking_bp = Blueprint("tracking", __name__, url_prefix="/api/tracking")


@contextmanager
def _db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@tracking_bp.get("/overview")
def get_tracking_overview():
    try:
        with _db_session() as db:
            return jsonify(handle_overview(db)), 200
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.get("/order/<string:order_id>")
def get_order_by_id(order_id):
    try:
        with _db_session() as db:
            return jsonify(handle_order_by_id(order_id, db)), 200
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.get("/tracker-options")
def get_tracker_options():
    try:
        with _db_session() as db:
            return jsonify(handle_tracker_options(db)), 200
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.post("/track/work-order")
def track_by_work_order():
    data = request.get_json(silent=True) or {}
    try:
        with _db_session() as db:
            return jsonify(handle_track_by_work_order(data, db)), 200
    except ValidationError as exc:
        return jsonify({"detail": exc.errors()}), 400
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.post("/track/batch")
def track_by_batch():
    data = request.get_json(silent=True) or {}
    try:
        with _db_session() as db:
            return jsonify(handle_track_by_batch(data, db)), 200
    except ValidationError as exc:
        return jsonify({"detail": exc.errors()}), 400
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.get("/created-work-orders")
def get_created_work_orders():
    try:
        with _db_session() as db:
            return jsonify(handle_created_work_orders(db)), 200
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.post("/created-work-orders/details")
def get_created_work_order_details():
    data = request.get_json(silent=True) or {}
    try:
        with _db_session() as db:
            return jsonify(handle_created_work_order_details(data, db)), 200
    except ValidationError as exc:
        return jsonify({"detail": exc.errors()}), 400
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.get("/scheduled-work-orders")
def get_scheduled_work_orders():
    try:
        with _db_session() as db:
            return jsonify(handle_scheduled_work_orders(db)), 200
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.get("/executed-work-orders")
def get_executed_work_orders():
    try:
        with _db_session() as db:
            return jsonify(handle_executed_work_orders(db)), 200
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500


@tracking_bp.get("/ready-for-delivery")
def get_ready_for_delivery():
    try:
        with _db_session() as db:
            return jsonify(handle_ready_for_delivery(db)), 200
    except TrackingServiceError as exc:
        return jsonify({"detail": exc.detail}), exc.status_code
    except Exception as exc:
        return jsonify({"detail": str(exc)}), 500