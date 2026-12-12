import os
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from pydantic import BaseModel
from sqlalchemy import create_engine, desc, distinct, func, or_
from sqlalchemy.orm import Session, sessionmaker

from app.models.tracking_model import (
    BatchOrder,
    MachineAssignment,
    MasterScheduling2,
    MasterScheduling3,
    MasterScheduling4,
    OEE,
    Tracking,
)

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError(f"DATABASE_URL is not set in {ENV_PATH}")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class TrackingServiceError(Exception):
    def __init__(self, detail: str, status_code: int = 400):
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


class WorkOrderTrackRequest(BaseModel):
    work_order: str


class BatchTrackRequest(BaseModel):
    batch_id: str


class CreatedWorkOrderDetailRequest(BaseModel):
    work_order: str


class TrackingOverviewResponse(BaseModel):
    total_wo: int
    in_progress: int
    completed: int
    overall_oee: str
    oee_segments: List[float]


class OrderDetailResponse(BaseModel):
    id: str
    customer_name: Optional[str] = None
    product_name: Optional[str] = None
    status: Optional[str] = None
    estimate_start: Optional[Any] = None
    actual_start: Optional[Any] = None
    estimate_end: Optional[Any] = None
    actual_end: Optional[Any] = None
    defects: Optional[Any] = None
    quantity_completed: Optional[Any] = None
    quantity_remaining: Optional[Any] = None
    total_quantity: Optional[Any] = None


class TrackerOptionsResponse(BaseModel):
    work_orders: List[str]
    batches: List[str]


def _latest_for_batch(db: Session, model: Any, batch_id: str):
    q = db.query(
        model.work_order,
        model.batch_id,
        model.batch_quantity,
        model.status,
        model.machine_name,
        model.start_time,
        model.end_time,
    ).filter(model.batch_id == batch_id)

    row = q.order_by(desc(model.start_time)).first()
    if row is None:
        return None

    return SimpleNamespace(
        work_order=row[0],
        batch_id=row[1],
        batch_quantity=row[2],
        status=row[3],
        machine_name=row[4],
        start_time=row[5],
        end_time=row[6],
    )


def _format_dt(val: Any) -> str:
    if val is None:
        return ""
    return str(val)


def get_overview_data(db: Session) -> Dict[str, Any]:
    total_wo = db.query(func.count()).select_from(Tracking).scalar() or 0
    in_progress = (
        db.query(func.count())
        .select_from(Tracking)
        .filter(or_(Tracking.status == "In-Progress", Tracking.status == "Pending"))
        .scalar()
        or 0
    )
    completed = (
        db.query(func.count())
        .select_from(Tracking)
        .filter(Tracking.status == "Completed")
        .scalar()
        or 0
    )

    oee_rows = db.query(OEE.oee).filter(OEE.oee.isnot(None)).all()
    if oee_rows:
        total_oee = sum(float(r[0]) for r in oee_rows)
        overall_oee = f"{(total_oee / len(oee_rows)) * 100:.2f}"
    else:
        overall_oee = "N/A"

    resp = TrackingOverviewResponse(
        total_wo=int(total_wo),
        in_progress=int(in_progress),
        completed=int(completed),
        overall_oee=overall_oee,
        oee_segments=[88.66, 88.0, 95.33],
    )
    return resp.model_dump()


def get_order_details_by_id(order_id: str, db: Session) -> Dict[str, Any]:
    clean_id = (order_id or "").strip()
    if not clean_id:
        raise TrackingServiceError("Order ID is required", status_code=400)

    row = db.query(Tracking).filter(Tracking.id == clean_id).first()
    if not row:
        raise TrackingServiceError(
            f"No results found for Order ID {clean_id}", status_code=404
        )

    resp = OrderDetailResponse(
        id=str(row.id),
        customer_name=row.customer_name,
        product_name=row.product_name,
        status=row.status,
        estimate_start=_format_dt(row.estimate_start),
        actual_start=_format_dt(row.actual_start),
        estimate_end=_format_dt(row.estimate_end),
        actual_end=_format_dt(row.actual_end),
        defects=row.defects,
        quantity_completed=row.quantity_completed,
        quantity_remaining=row.quantity_remaining,
        total_quantity=row.total_quantity,
    )
    return resp.model_dump()


def get_tracker_options_data(db: Session) -> Dict[str, Any]:
    wo_rows = (
        db.query(distinct(BatchOrder.work_order))
        .filter(
            BatchOrder.work_order.isnot(None),
            func.trim(BatchOrder.work_order) != "",
        )
        .all()
    )
    bo_batch_rows = (
        db.query(distinct(BatchOrder.batch_id))
        .filter(
            BatchOrder.batch_id.isnot(None),
            func.trim(BatchOrder.batch_id) != "",
        )
        .all()
    )
    ma_batch_rows = (
        db.query(distinct(MachineAssignment.batch_id))
        .filter(
            MachineAssignment.batch_id.isnot(None),
            func.trim(MachineAssignment.batch_id) != "",
        )
        .all()
    )

    work_orders: List[str] = []
    for r in wo_rows:
        if r[0] is not None:
            wo_val = str(r[0]).strip()
            if wo_val and wo_val not in work_orders:
                work_orders.append(wo_val)

    batch_set: List[str] = []
    for r in bo_batch_rows + ma_batch_rows:
        if r[0] is not None:
            b_val = str(r[0]).strip()
            if b_val and b_val not in batch_set:
                batch_set.append(b_val)

    resp = TrackerOptionsResponse(work_orders=work_orders, batches=batch_set)
    return resp.model_dump()


def track_work_order_data(payload: WorkOrderTrackRequest, db: Session) -> Dict[str, Any]:
    work_order = (payload.work_order or "").strip()
    if not work_order:
        raise TrackingServiceError("Work order is required", status_code=400)

    orders = (
        db.query(BatchOrder)
        .filter(BatchOrder.work_order == work_order)
        .order_by(BatchOrder.batch_id)
        .all()
    )
    if not orders:
        return {
            "found": False,
            "message": "No records found for the specified Work Order",
        }

    first = orders[0]
    batch_ids: List[str] = []
    for row in orders:
        if row.batch_id is not None and str(row.batch_id) not in batch_ids:
            batch_ids.append(str(row.batch_id))

    dynamic_vars: Dict[str, int] = {}
    status1 = ""

    for idx, batch_id in enumerate(batch_ids, start=1):
        chosen = None
        stage_val: Optional[int] = None

        ms3 = _latest_for_batch(db, MasterScheduling3, batch_id)
        if ms3:
            chosen = ms3
            stage_val = 3
        else:
            ms4 = _latest_for_batch(db, MasterScheduling4, batch_id)
            if ms4:
                chosen = ms4
                stage_val = 4
            else:
                ms2 = _latest_for_batch(db, MasterScheduling2, batch_id)
                if ms2:
                    chosen = ms2
                    stage_val = 2
                else:
                    bo_row = (
                        db.query(BatchOrder)
                        .filter(BatchOrder.batch_id == batch_id)
                        .first()
                    )
                    if bo_row:
                        chosen = bo_row
                        stage_val = 1

        if stage_val is not None:
            dynamic_vars[f"x{idx}"] = stage_val

        if chosen is not None:
            status1 = getattr(chosen, "status", None) or "Unknown"

        if "x1" in dynamic_vars and "x2" in dynamic_vars:
            ms4_count = (
                db.query(func.count())
                .select_from(MasterScheduling4)
                .filter(MasterScheduling4.work_order == work_order)
                .scalar()
                or 0
            )
            ms2_count = (
                db.query(func.count())
                .select_from(MasterScheduling2)
                .filter(MasterScheduling2.work_order == work_order)
                .scalar()
                or 0
            )
            bo_count = (
                db.query(func.count())
                .select_from(BatchOrder)
                .filter(BatchOrder.work_order == work_order)
                .scalar()
                or 0
            )

            if bo_count > 0 and ms2_count == 0:
                status1 = "NOT YET SCHEDULED"
            elif ms2_count < bo_count and ms2_count != 0:
                status1 = "UNDER SCHEDULING"
            elif ms4_count < ms2_count and ms4_count != 0:
                status1 = "UNDER  EXECUTION"

    batch_rows_out = []
    for batch_id in batch_ids:
        chosen = None
        checker = 0

        ms3 = _latest_for_batch(db, MasterScheduling3, batch_id)
        if ms3:
            chosen = ms3
            if getattr(ms3, "end_time", None) is None:
                checker = 1

        if chosen is None:
            ms4 = _latest_for_batch(db, MasterScheduling4, batch_id)
            if ms4:
                chosen = ms4
                if getattr(ms4, "end_time", None) is None:
                    checker = 1

        if chosen is None:
            ms2 = _latest_for_batch(db, MasterScheduling2, batch_id)
            if ms2:
                chosen = ms2

        if chosen is None:
            chosen = (
                db.query(BatchOrder)
                .filter(BatchOrder.batch_id == batch_id)
                .first()
            )

        if chosen is not None:
            b_qty = getattr(chosen, "batch_quantity", "")
            b_status = getattr(chosen, "status", None) or "Unknown"
            m_name = getattr(chosen, "machine_name", None) or ""
            if checker == 1:
                b_status = f"{b_status}({m_name})"

            batch_rows_out.append(
                {
                    "batch_id": getattr(chosen, "batch_id", batch_id),
                    "batch_quantity": "" if b_qty is None else b_qty,
                    "status": b_status,
                }
            )

    machines: List[str] = []
    instructions: List[str] = []
    for row in orders:
        if row.machine and row.machine not in machines:
            machines.append(row.machine)
        if row.instructions and row.instructions not in instructions:
            instructions.append(row.instructions)

    return {
        "found": True,
        "work_order": first.work_order,
        "overall_quantity": first.quantity,
        "batch_size": first.batch_size,
        "num_batches": len(batch_ids),
        "status": status1,
        "batches": batch_rows_out,
        "order_summary": {
            "work_order": first.work_order,
            "company_name": first.company_name,
            "customer_name": first.customer_name,
            "product": first.product,
            "order_received_date": _format_dt(first.order_received_date),
            "expected_delivery_date": _format_dt(first.expected_delivery_date),
            "status": getattr(first, "status", None) or "Created",
            "batch_ids": batch_ids,
            "machines": machines,
            "instructions": instructions,
        },
    }


def track_batch_data(payload: BatchTrackRequest, db: Session) -> Dict[str, Any]:
    batch_id = (payload.batch_id or "").strip()
    if not batch_id:
        raise TrackingServiceError("Batch ID is required", status_code=400)

    batch_row = (
        db.query(BatchOrder).filter(BatchOrder.batch_id == batch_id).first()
    )
    if not batch_row:
        return {
            "found": False,
            "message": "No records found for the specified Batch ID",
        }

    ms3_count = (
        db.query(func.count())
        .select_from(MasterScheduling3)
        .filter(MasterScheduling3.batch_id == batch_id)
        .scalar()
        or 0
    )
    ms4_count = (
        db.query(func.count())
        .select_from(MasterScheduling4)
        .filter(MasterScheduling4.batch_id == batch_id)
        .scalar()
        or 0
    )
    ms2_count = (
        db.query(func.count())
        .select_from(MasterScheduling2)
        .filter(MasterScheduling2.batch_id == batch_id)
        .scalar()
        or 0
    )
    bo_count = (
        db.query(func.count())
        .select_from(BatchOrder)
        .filter(BatchOrder.batch_id == batch_id)
        .scalar()
        or 0
    )

    if bo_count > 0 and ms2_count == 0:
        status1 = "NOT YET SCHEDULED"
    elif ms2_count > 0 and ms2_count < bo_count:
        status1 = "UNDER SCHEDULING"
    elif ms2_count == bo_count and ms4_count == 0:
        status1 = "SCHEDULED"
    elif ms4_count > 0 and ms4_count < ms2_count:
        status1 = "UNDER EXECUTION"
    elif ms4_count > 0 and ms4_count == ms2_count:
        status1 = "MANUAL EXECUTION COMPLETED"
    elif ms3_count > 0:
        status1 = "AUTOMATICALLY EXECUTED"
    else:
        status1 = "NOT FOUND"

    machine_row = (
        _latest_for_batch(db, MasterScheduling3, batch_id)
        or _latest_for_batch(db, MasterScheduling4, batch_id)
        or _latest_for_batch(db, MasterScheduling2, batch_id)
    )

    machine_details = None
    if machine_row is not None:
        machine_details = {
            "batch_id": machine_row.batch_id,
            "machine_name": machine_row.machine_name or "Machines not yet assigned",
            "status": machine_row.status or "Unknown",
        }

    return {
        "found": True,
        "batch_id": batch_id,
        "batch_quantity": batch_row.batch_quantity,
        "work_order": batch_row.work_order,
        "overall_quantity": batch_row.quantity,
        "status": status1,
        "machine_details": machine_details,
    }


def get_created_work_orders_data(db: Session) -> Dict[str, Any]:
    scheduled_wos = (
        db.query(MasterScheduling2.work_order)
        .filter(MasterScheduling2.work_order.isnot(None))
        .distinct()
    )
    rows = (
        db.query(distinct(BatchOrder.work_order))
        .filter(
            BatchOrder.work_order.isnot(None),
            ~BatchOrder.work_order.in_(scheduled_wos),
        )
        .all()
    )
    return {"work_orders": [str(r[0]) for r in rows if r[0] is not None]}


def get_created_work_order_details_data(
    payload: CreatedWorkOrderDetailRequest, db: Session
) -> Dict[str, Any]:
    work_order = (payload.work_order or "").strip()
    if not work_order:
        raise TrackingServiceError("Work order is required", status_code=400)

    rows = (
        db.query(BatchOrder)
        .filter(BatchOrder.work_order == work_order)
        .order_by(BatchOrder.batch_id)
        .all()
    )
    if not rows:
        return {"found": False, "message": "No details found for this work order."}

    first = rows[0]
    batch_ids: List[str] = []
    machines: List[str] = []
    instructions: List[str] = []

    for r in rows:
        if r.batch_id and str(r.batch_id) not in batch_ids:
            batch_ids.append(str(r.batch_id))
        if r.machine and str(r.machine) not in machines:
            machines.append(str(r.machine))
        if r.instructions and str(r.instructions) not in instructions:
            instructions.append(str(r.instructions))

    return {
        "found": True,
        "work_order": first.work_order,
        "company_name": first.company_name,
        "customer_name": first.customer_name,
        "product": first.product,
        "order_received_date": _format_dt(first.order_received_date),
        "expected_delivery_date": _format_dt(first.expected_delivery_date),
        "status": getattr(first, "status", None) or "Created",
        "batch_ids": batch_ids,
        "machines": machines,
        "instructions": instructions,
    }


def get_scheduled_work_orders_data(db: Session) -> Dict[str, Any]:
    rows = (
        db.query(
            MasterScheduling2.work_order,
            MasterScheduling2.batch_id,
            MasterScheduling2.batch_quantity,
            MasterScheduling2.status,
            MasterScheduling2.machine_name,
            MasterScheduling2.start_time,
            MasterScheduling2.end_time,
        )
        .filter(MasterScheduling2.work_order.isnot(None))
        .order_by(MasterScheduling2.work_order, MasterScheduling2.batch_id)
        .all()
    )

    items = []
    work_order_set = []
    for r in rows:
        wo = str(r[0]) if r[0] is not None else ""
        if wo and wo not in work_order_set:
            work_order_set.append(wo)
        items.append(
            {
                "work_order": wo,
                "batch_id": "" if r[1] is None else str(r[1]),
                "batch_quantity": "" if r[2] is None else r[2],
                "status": "" if r[3] is None else str(r[3]),
                "machine_name": "" if r[4] is None else str(r[4]),
                "start_time": _format_dt(r[5]),
                "end_time": _format_dt(r[6]),
            }
        )

    return {"work_orders": work_order_set, "items": items}


def get_executed_work_orders_data(db: Session) -> Dict[str, Any]:
    ms3_rows = (
        db.query(
            MasterScheduling3.work_order,
            MasterScheduling3.batch_id,
            MasterScheduling3.batch_quantity,
            MasterScheduling3.status,
            MasterScheduling3.machine_name,
            MasterScheduling3.start_time,
            MasterScheduling3.end_time,
        )
        .filter(MasterScheduling3.work_order.isnot(None))
        .order_by(MasterScheduling3.work_order, MasterScheduling3.batch_id)
        .all()
    )

    ms4_rows = (
        db.query(
            MasterScheduling4.work_order,
            MasterScheduling4.batch_id,
            MasterScheduling4.batch_quantity,
            MasterScheduling4.status,
            MasterScheduling4.machine_name,
            MasterScheduling4.start_time,
            MasterScheduling4.end_time,
        )
        .filter(MasterScheduling4.work_order.isnot(None))
        .order_by(MasterScheduling4.work_order, MasterScheduling4.batch_id)
        .all()
    )

    items = []
    work_order_set = []

    for exec_mode, rows in (("Automatic", ms3_rows), ("Manual", ms4_rows)):
        for r in rows:
            wo = str(r[0]) if r[0] is not None else ""
            if wo and wo not in work_order_set:
                work_order_set.append(wo)
            items.append(
                {
                    "execution_mode": exec_mode,
                    "work_order": wo,
                    "batch_id": "" if r[1] is None else str(r[1]),
                    "batch_quantity": "" if r[2] is None else r[2],
                    "status": "" if r[3] is None else str(r[3]),
                    "machine_name": "" if r[4] is None else str(r[4]),
                    "start_time": _format_dt(r[5]),
                    "end_time": _format_dt(r[6]),
                }
            )

    return {"work_orders": work_order_set, "items": items}


def get_ready_for_delivery_data(db: Session) -> Dict[str, Any]:
    rows = (
        db.query(Tracking)
        .filter(Tracking.status == "Completed")
        .order_by(Tracking.id)
        .all()
    )

    items = []
    order_id_set = []
    for r in rows:
        oid = str(r.id) if r.id is not None else ""
        if oid and oid not in order_id_set:
            order_id_set.append(oid)
        items.append(
            {
                "order_id": oid,
                "customer_name": "" if r.customer_name is None else str(r.customer_name),
                "product_name": "" if r.product_name is None else str(r.product_name),
                "status": "" if r.status is None else str(r.status),
                "total_quantity": "" if r.total_quantity is None else r.total_quantity,
                "quantity_completed": "" if r.quantity_completed is None else r.quantity_completed,
                "quantity_remaining": "" if r.quantity_remaining is None else r.quantity_remaining,
                "actual_end": _format_dt(r.actual_end),
            }
        )

    return {"order_ids": order_id_set, "items": items}