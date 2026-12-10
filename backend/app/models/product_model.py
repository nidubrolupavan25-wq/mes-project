from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field


class ProductTypeCreate(BaseModel):
    product_type: str = Field(..., min_length=1, max_length=255)
    product_type_code: str = Field(..., min_length=1, max_length=255)


class ProductTypeUpdate(BaseModel):
    product_type: str = Field(..., min_length=1, max_length=255)
    product_type_code: str = Field(..., min_length=1, max_length=255)


class ProductTypeOut(BaseModel):
    serial_no: int
    product_type: str
    product_type_code: str


class ProductCreate(BaseModel):
    product_name: str = Field(..., min_length=1, max_length=255)
    product_code: str = Field(..., min_length=1, max_length=50)
    product_type: str = Field(..., min_length=1, max_length=255)
    product_quantity: Decimal = Field(..., ge=0)
    product_measures: str = Field(..., min_length=1, max_length=50)
    model: Optional[str] = Field(default=None, max_length=40)


class ProductUpdate(BaseModel):
    product_name: str = Field(..., min_length=1, max_length=255)
    product_code: str = Field(..., min_length=1, max_length=50)
    product_type: str = Field(..., min_length=1, max_length=255)
    product_quantity: Decimal = Field(..., ge=0)
    product_measures: str = Field(..., min_length=1, max_length=50)
    model: Optional[str] = Field(default=None, max_length=40)


class ProductOut(BaseModel):
    product_id: int
    product_name: str
    product_code: str
    product_type: str
    product_type_code: str
    product_quantity: Decimal
    product_measures: str
    model: Optional[str] = None