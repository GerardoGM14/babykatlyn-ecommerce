from typing import Any

from sqlalchemy import JSON, Boolean, Integer, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin

JsonDoc = JSON().with_variant(JSONB(), "postgresql")


class Banner(Base, TimestampMixin):
    """Una diapositiva del carrusel de la portada."""

    __tablename__ = "banners"

    id: Mapped[int] = mapped_column(primary_key=True)
    tag: Mapped[str] = mapped_column(String(60))
    title: Mapped[str] = mapped_column(String(120))
    text: Mapped[str] = mapped_column(String(240), default="")
    cta_label: Mapped[str] = mapped_column(String(40))
    cta_href: Mapped[str] = mapped_column(String(300))
    image_url: Mapped[str] = mapped_column(String(300))
    image_alt: Mapped[str] = mapped_column(String(160), default="")
    # Encuadre de la foto (CSS object-position), p. ej. "center 28%".
    image_position: Mapped[str] = mapped_column(String(40), default="center")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    position: Mapped[int] = mapped_column(Integer, default=0)


class StoreSettings(Base, TimestampMixin):
    """Configuración de la tienda (una sola fila): WhatsApp, tienda física, envíos y pagos."""

    __tablename__ = "store_settings"

    id: Mapped[int] = mapped_column(primary_key=True)
    data: Mapped[dict[str, Any]] = mapped_column(JsonDoc, default=dict)
