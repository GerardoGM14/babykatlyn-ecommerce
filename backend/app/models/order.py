from decimal import Decimal

from sqlalchemy import ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin


class Order(Base, TimestampMixin):
    """Pedido hecho desde la tienda. La clienta paga por Yape/transferencia y sube el voucher."""

    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(primary_key=True)
    # Código que ve la clienta y que se dicta por WhatsApp (BK-7F3KQ2).
    code: Mapped[str] = mapped_column(String(16), unique=True)
    # nuevo → pagado → enviado → entregado; o cancelado.
    status: Mapped[str] = mapped_column(String(20), default="nuevo", index=True)
    customer_name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(20))
    document: Mapped[str | None] = mapped_column(String(15))
    # lima | provincia | recojo
    delivery_type: Mapped[str] = mapped_column(String(20))
    district: Mapped[str | None] = mapped_column(String(80))
    address: Mapped[str | None] = mapped_column(String(240))
    reference: Mapped[str | None] = mapped_column(String(240))
    city: Mapped[str | None] = mapped_column(String(80))
    carrier: Mapped[str | None] = mapped_column(String(40))
    notes: Mapped[str | None] = mapped_column(String(500))
    subtotal: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    shipping: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    total: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    # Ruta del voucher dentro de la carpeta privada de archivos (no se sirve en público).
    voucher_path: Mapped[str | None] = mapped_column(String(300))
    admin_note: Mapped[str | None] = mapped_column(String(500))

    items: Mapped[list["OrderItem"]] = relationship(
        back_populates="order", cascade="all, delete-orphan", order_by="OrderItem.id"
    )


class OrderItem(Base):
    """Copia del producto al momento de comprar: si luego cambia el precio, el pedido no cambia."""

    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), index=True)
    product_slug: Mapped[str] = mapped_column(String(160))
    product_name: Mapped[str] = mapped_column(String(200))
    code: Mapped[str | None] = mapped_column(String(30))
    size: Mapped[str | None] = mapped_column(String(60))
    unit_price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    quantity: Mapped[int] = mapped_column(Integer)
    image_url: Mapped[str | None] = mapped_column(String(300))

    order: Mapped[Order] = relationship(back_populates="items")
