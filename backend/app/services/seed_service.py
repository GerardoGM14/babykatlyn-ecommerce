"""Carga inicial: categorías, catálogo importado de Canva y la cuenta de administración.

Es idempotente: se ejecuta en cada arranque del contenedor y solo inserta lo que falta.
- Categorías: agrega las que no existan (por slug); no pisa cambios hechos desde el admin.
- Productos: solo si la tabla está vacía (primera vez).
- Administradora: solo si no hay ningún usuario y ADMIN_EMAIL / ADMIN_PASSWORD están definidos.
- Configuración y banners de la portada: solo la primera vez (si aún no hay configuración guardada),
  así no reaparecen si la dueña borra los banners.
"""

import json
import logging
from decimal import Decimal
from pathlib import Path
from typing import Any

from app.core.config import Settings
from app.core.security import hash_password
from app.models import Banner, Category, Product, StoreSettings, User
from app.repositories.content_repository import ContentRepository
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.repositories.user_repository import UserRepository
from app.schemas.content import BannerInput, StoreSettingsData
from app.services.product_service import search_text_for

logger = logging.getLogger("app.seed")

DATA_DIR = Path(__file__).resolve().parent.parent / "seed"


def load_json(name: str) -> list[dict[str, Any]]:
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


class SeedService:
    def __init__(
        self,
        categories: CategoryRepository,
        products: ProductRepository,
        users: UserRepository,
        content: ContentRepository,
    ) -> None:
        self._categories = categories
        self._products = products
        self._users = users
        self._content = content

    def seed_categories(self, data: list[dict[str, Any]]) -> int:
        existing = self._categories.by_slug()
        added = 0
        for position, c in enumerate(data):
            if c["slug"] in existing:
                continue
            self._categories.add(
                Category(
                    slug=c["slug"],
                    name=c["name"],
                    short_name=c["shortName"],
                    age_range=c["ageRange"],
                    is_clothing=c["isClothing"],
                    subcategories=c["subcategories"],
                    position=position,
                )
            )
            added += 1
        self._products.save()
        return added

    def seed_products(self, data: list[dict[str, Any]]) -> int:
        if self._products.count() > 0:
            return 0
        categories = self._categories.by_slug()
        products = []
        for position, p in enumerate(data):
            category = categories.get(p["category"])
            if category is None:
                logger.warning("Producto %s sin categoría válida: %s", p["slug"], p["category"])
                continue
            compare_at = p.get("compareAt")
            products.append(
                Product(
                    slug=p["slug"],
                    code=p["code"],
                    name=p["name"],
                    category_id=category.id,
                    subcategory=p["subcategory"],
                    price=Decimal(str(p["price"])),
                    compare_at=Decimal(str(compare_at)) if compare_at is not None else None,
                    sizes=p["sizes"],
                    material=p["material"],
                    image_url=p["image"],
                    exclusive=p["exclusive"],
                    status="activo",
                    position=position,
                    search_text=search_text_for(p["name"], p["code"], p["subcategory"]),
                    source=p.get("source"),
                )
            )
        self._products.add_all(products)
        self._products.save()
        return len(products)

    def seed_admin(self, settings: Settings) -> bool:
        if self._users.count() > 0:
            return False
        if not settings.admin_email or not settings.admin_password:
            logger.warning(
                "No hay usuarios y faltan ADMIN_EMAIL / ADMIN_PASSWORD: nadie podrá entrar."
            )
            return False
        self._users.add(
            User(
                email=settings.admin_email.strip().lower(),
                name=settings.admin_name,
                password_hash=hash_password(settings.admin_password),
                role="admin",
            )
        )
        return True

    def seed_content(self, banners: list[dict[str, Any]]) -> bool:
        if self._content.settings() is not None:
            return False
        self._content.add(StoreSettings(id=1, data=StoreSettingsData().model_dump(mode="json")))
        for position, raw in enumerate(banners):
            data = BannerInput.model_validate(raw)
            self._content.add(Banner(position=position, **data.model_dump()))
        self._content.save()
        return True

    def run(self, settings: Settings) -> None:
        categories = self.seed_categories(load_json("categorias.json"))
        products = self.seed_products(load_json("productos.json"))
        admin = self.seed_admin(settings)
        if self.seed_content(load_json("banners.json")):
            logger.info("Configuración y banners iniciales creados")
        logger.info(
            "Carga inicial: %d categorías y %d productos nuevos%s",
            categories,
            products,
            "; cuenta de administración creada" if admin else "",
        )
