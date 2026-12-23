"""Capa de modelos: tablas de SQLAlchemy.

Importa aquí cada modelo nuevo para que Alembic lo detecte al autogenerar migraciones.
"""

from app.db.base import Base
from app.models.catalog import Category, Product
from app.models.content import Banner, StoreSettings
from app.models.order import Order, OrderItem
from app.models.user import User, UserSession

__all__ = [
    "Banner",
    "Base",
    "Category",
    "Order",
    "OrderItem",
    "Product",
    "StoreSettings",
    "User",
    "UserSession",
]
