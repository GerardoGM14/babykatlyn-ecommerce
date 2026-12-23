from datetime import datetime
from decimal import Decimal

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, Numeric, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

# JSONB en Postgres; JSON genérico en SQLite (pruebas).
JsonList = JSON().with_variant(JSONB(), "postgresql")


class Category(Base, TimestampMixin):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True)
    name: Mapped[str] = mapped_column(String(120))
    short_name: Mapped[str] = mapped_column(String(60))
    # Rango de edad que se muestra sobre la foto ("0-3 años"); solo ropa por edad.
    age_range: Mapped[str | None] = mapped_column(String(30))
    # Cuenta para el envío gratis (solo ropa).
    is_clothing: Mapped[bool] = mapped_column(Boolean, default=True)
    subcategories: Mapped[list[str]] = mapped_column(JsonList, default=list)
    position: Mapped[int] = mapped_column(Integer, default=0)


class Product(Base, TimestampMixin):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(160), unique=True)
    # Código del catálogo (RVI001). Algunos accesorios no tienen.
    code: Mapped[str | None] = mapped_column(String(30), index=True)
    name: Mapped[str] = mapped_column(String(200))
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"), index=True)
    subcategory: Mapped[str | None] = mapped_column(String(80))
    # Precio de venta actual.
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    # Precio anterior (tachado) cuando está rebajado.
    compare_at: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    sizes: Mapped[list[str]] = mapped_column(JsonList, default=list)
    material: Mapped[str | None] = mapped_column(String(120))
    image_url: Mapped[str | None] = mapped_column(String(300))
    # Exclusivo: se vende por serie y tiene precio propio.
    exclusive: Mapped[bool] = mapped_column(Boolean, default=False)
    # activo | oculto
    status: Mapped[str] = mapped_column(String(20), default="activo")
    # Orden en el catálogo (el de Canva); al restaurar un producto vuelve a su lugar.
    position: Mapped[int] = mapped_column(Integer, default=0, index=True)
    # Nombre, código y subcategoría en minúsculas y sin tildes, para la búsqueda.
    search_text: Mapped[str] = mapped_column(String(400), default="")
    # De qué catálogo y página de Canva salió.
    source: Mapped[str | None] = mapped_column(String(60))
    # Borrado lógico: permite deshacer la eliminación.
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)

    category: Mapped[Category] = relationship(lazy="joined")
