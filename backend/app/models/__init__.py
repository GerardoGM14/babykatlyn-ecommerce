"""Capa de modelos: tablas de SQLAlchemy.

Importa aquí cada modelo nuevo para que Alembic lo detecte al autogenerar migraciones:

    from app.models.product import Product  # noqa: F401
"""

from app.db.base import Base

__all__ = ["Base"]
