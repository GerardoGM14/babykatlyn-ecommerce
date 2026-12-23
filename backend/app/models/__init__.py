"""Capa de modelos: tablas de SQLAlchemy.

Importa aquí cada modelo nuevo para que Alembic lo detecte al autogenerar migraciones.
"""

from app.db.base import Base
from app.models.catalog import Category, Product
from app.models.user import User, UserSession

__all__ = ["Base", "Category", "Product", "User", "UserSession"]
