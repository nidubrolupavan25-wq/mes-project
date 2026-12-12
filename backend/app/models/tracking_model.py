from sqlalchemy import Column, DateTime, Integer, Numeric, String, Text
from sqlalchemy.orm import declarative_base

Base = declarative_base()


class Tracking(Base):
    __tablename__ = "tracking"

    id = Column(String(100), primary_key=True, index=True)
    customer_name = Column(String(255), nullable=True)
    product_name = Column(String(255), nullable=True)
    status = Column(String(100), nullable=True)
    estimate_start = Column(DateTime, nullable=True)
    actual_start = Column(DateTime, nullable=True)
    estimate_end = Column(DateTime, nullable=True)
    actual_end = Column(DateTime, nullable=True)
    defects = Column(Integer, nullable=True)
    quantity_completed = Column(Integer, nullable=True)
    quantity_remaining = Column(Integer, nullable=True)
    total_quantity = Column(Integer, nullable=True)


class OEE(Base):
    __tablename__ = "oee"

    id = Column(Integer, primary_key=True, autoincrement=True)
    oee = Column(Numeric(10, 4), nullable=True)


class BatchOrder(Base):
    __tablename__ = "batch_orders"

    id = Column(Integer, primary_key=True, autoincrement=True)
    work_order = Column(String(100), index=True, nullable=True)
    batch_id = Column(String(100), index=True, nullable=True)
    quantity = Column(Integer, nullable=True)
    batch_quantity = Column(Integer, nullable=True)
    batch_size = Column(Integer, nullable=True)
    company_name = Column(String(255), nullable=True)
    customer_name = Column(String(255), nullable=True)
    product = Column(String(255), nullable=True)
    order_received_date = Column(String(100), nullable=True)
    expected_delivery_date = Column(String(100), nullable=True)
    status = Column(String(100), nullable=True)
    instructions = Column(Text, nullable=True)
    machine = Column(String(255), nullable=True)


class MachineAssignment(Base):
    __tablename__ = "machine_assignments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    batch_id = Column(String(100), index=True, nullable=True)


class MasterScheduling2(Base):
    __tablename__ = "master_scheduling2"

    work_order = Column(String(100), primary_key=True, index=True, nullable=False)
    batch_id = Column(String(100), primary_key=True, index=True, nullable=False)
    machine_name = Column(String(255), primary_key=True, nullable=False)
    start_time = Column(DateTime, primary_key=True, nullable=False)
    batch_size = Column(String(100), nullable=True)
    batch_quantity = Column(Integer, nullable=True)
    product_name = Column(String(255), nullable=True)
    operator = Column(String(100), nullable=True)
    timer = Column(String(100), nullable=True)
    end_time = Column(DateTime, nullable=True)
    status = Column(String(100), nullable=True)
    product_id = Column(String(100), nullable=True)
    shift = Column(String(100), nullable=True)


class MasterScheduling3(Base):
    __tablename__ = "master_scheduling3"

    work_order = Column(String(100), primary_key=True, index=True, nullable=False)
    batch_id = Column(String(100), primary_key=True, index=True, nullable=False)
    machine_name = Column(String(255), primary_key=True, nullable=False)
    start_time = Column(String(100), primary_key=True, nullable=False)
    batch_size = Column(String(100), nullable=True)
    batch_quantity = Column(Integer, nullable=True)
    product_name = Column(String(255), nullable=True)
    operator = Column(String(100), nullable=True)
    timer = Column(String(100), nullable=True)
    end_time = Column(String(100), nullable=True)
    status = Column(String(100), nullable=True)
    product_id = Column(String(100), nullable=True)
    shift = Column(String(100), nullable=True)


class MasterScheduling4(Base):
    __tablename__ = "master_scheduling4"

    work_order = Column(String(100), primary_key=True, index=True, nullable=False)
    batch_id = Column(String(100), primary_key=True, index=True, nullable=False)
    machine_name = Column(String(255), primary_key=True, nullable=False)
    start_time = Column(String(100), primary_key=True, nullable=False)
    batch_size = Column(String(100), nullable=True)
    batch_quantity = Column(Integer, nullable=True)
    product_name = Column(String(255), nullable=True)
    operator = Column(String(100), nullable=True)
    timer = Column(String(100), nullable=True)
    end_time = Column(String(100), nullable=True)
    status = Column(String(100), nullable=True)
    product_id = Column(String(100), nullable=True)
    shift = Column(String(100), nullable=True)