from datetime import datetime
from typing import Literal

from pydantic import Field, field_validator

from app.schemas.base import CamelModel

OrderStatus = Literal["nuevo", "pagado", "enviado", "entregado", "cancelado"]
DeliveryType = Literal["lima", "provincia", "recojo"]


def _clean(v: str | None) -> str | None:
    v = " ".join((v or "").split())
    return v or None


class OrderItemInput(CamelModel):
    slug: str = Field(min_length=1, max_length=160)
    size: str | None = Field(default=None, max_length=60)
    quantity: int = Field(ge=1, le=20)


class OrderInput(CamelModel):
    """Datos del checkout. Los precios no vienen del navegador: se toman de la base."""

    customer_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(max_length=20)
    document: str | None = Field(default=None, max_length=15)
    delivery_type: DeliveryType
    district: str | None = Field(default=None, max_length=80)
    address: str | None = Field(default=None, max_length=240)
    reference: str | None = Field(default=None, max_length=240)
    city: str | None = Field(default=None, max_length=80)
    carrier: str | None = Field(default=None, max_length=40)
    notes: str | None = Field(default=None, max_length=500)
    items: list[OrderItemInput] = Field(min_length=1, max_length=30)

    @field_validator("customer_name")
    @classmethod
    def _name(cls, v: str) -> str:
        return " ".join(v.split())

    @field_validator("phone")
    @classmethod
    def _phone(cls, v: str) -> str:
        digits = "".join(c for c in v if c.isdigit())
        if not 6 <= len(digits) <= 15:
            raise ValueError("Escribe un celular válido.")
        return digits

    @field_validator("document", "district", "address", "reference", "city", "carrier", "notes")
    @classmethod
    def _optional(cls, v: str | None) -> str | None:
        return _clean(v)


class OrderItemOut(CamelModel):
    product_slug: str
    product_name: str
    code: str | None
    size: str | None
    unit_price: float
    quantity: int
    image_url: str | None


class OrderConfirmation(CamelModel):
    """Lo que ve la clienta después de comprar (sin datos de contacto ni dirección)."""

    code: str
    status: OrderStatus
    created_at: datetime
    first_name: str
    delivery_type: DeliveryType
    items: list[OrderItemOut]
    subtotal: float
    shipping: float
    total: float


class AdminOrderSummary(CamelModel):
    code: str
    status: OrderStatus
    created_at: datetime
    customer_name: str
    phone: str
    delivery_type: DeliveryType
    items_count: int
    total: float


class AdminOrderPage(CamelModel):
    items: list[AdminOrderSummary]
    total: int
    # Cuántos pedidos hay en cada estado (para las pestañas del admin).
    counts: dict[str, int]


class AdminOrderDetail(AdminOrderSummary):
    document: str | None
    district: str | None
    address: str | None
    reference: str | None
    city: str | None
    carrier: str | None
    notes: str | None
    admin_note: str | None
    has_voucher: bool
    subtotal: float
    shipping: float
    items: list[OrderItemOut]


class OrderPatch(CamelModel):
    status: OrderStatus | None = None
    admin_note: str | None = Field(default=None, max_length=500)
