from typing import Any, Dict
from sqlalchemy.orm import Session

from app.services.tracking_service import (
    BatchTrackRequest,
    CreatedWorkOrderDetailRequest,
    WorkOrderTrackRequest,
    get_created_work_order_details_data,
    get_created_work_orders_data,
    get_executed_work_orders_data,
    get_order_details_by_id,
    get_overview_data,
    get_ready_for_delivery_data,
    get_scheduled_work_orders_data,
    get_tracker_options_data,
    track_batch_data,
    track_work_order_data,
)


def handle_overview(db: Session) -> Dict[str, Any]:
    return get_overview_data(db)


def handle_order_by_id(order_id: str, db: Session) -> Dict[str, Any]:
    return get_order_details_by_id(order_id, db)


def handle_tracker_options(db: Session) -> Dict[str, Any]:
    return get_tracker_options_data(db)


def handle_track_by_work_order(
    payload_dict: Dict[str, Any], db: Session
) -> Dict[str, Any]:
    req = WorkOrderTrackRequest(**payload_dict)
    return track_work_order_data(req, db)


def handle_track_by_batch(
    payload_dict: Dict[str, Any], db: Session
) -> Dict[str, Any]:
    req = BatchTrackRequest(**payload_dict)
    return track_batch_data(req, db)


def handle_created_work_orders(db: Session) -> Dict[str, Any]:
    return get_created_work_orders_data(db)


def handle_created_work_order_details(
    payload_dict: Dict[str, Any], db: Session
) -> Dict[str, Any]:
    req = CreatedWorkOrderDetailRequest(**payload_dict)
    return get_created_work_order_details_data(req, db)


def handle_scheduled_work_orders(db: Session) -> Dict[str, Any]:
    return get_scheduled_work_orders_data(db)


def handle_executed_work_orders(db: Session) -> Dict[str, Any]:
    return get_executed_work_orders_data(db)


def handle_ready_for_delivery(db: Session) -> Dict[str, Any]:
    return get_ready_for_delivery_data(db)