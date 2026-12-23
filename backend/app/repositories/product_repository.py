from dataclasses import dataclass

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.models import Category, Product


@dataclass(frozen=True)
class ProductFilter:
    search: str = ""
    """Ya normalizado (minúsculas, sin tildes)."""
    category: str = ""
    status: str = "todos"


class ProductRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def _visible(self) -> Select[tuple[Product]]:
        return select(Product).where(Product.deleted_at.is_(None))

    def _filtered(self, f: ProductFilter) -> Select[tuple[Product]]:
        stmt = self._visible()
        if f.search:
            stmt = stmt.where(Product.search_text.contains(f.search, autoescape=True))
        if f.category:
            stmt = stmt.join(Product.category).where(Category.slug == f.category)
        match f.status:
            case "activos":
                stmt = stmt.where(Product.status == "activo")
            case "ocultos":
                stmt = stmt.where(Product.status == "oculto")
            case "exclusivos":
                stmt = stmt.where(Product.exclusive.is_(True))
            case "rebajados":
                stmt = stmt.where(Product.compare_at.is_not(None))
            case "sin-foto":
                stmt = stmt.where(Product.image_url.is_(None))
        return stmt

    def page(self, f: ProductFilter, offset: int, limit: int) -> tuple[list[Product], int]:
        stmt = self._filtered(f)
        total = self._db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        items = self._db.scalars(
            stmt.order_by(Product.position, Product.id).offset(offset).limit(limit)
        ).all()
        return list(items), total

    # ---- Tienda: solo productos publicados (activos y no eliminados) ----
    def _published(self) -> Select[tuple[Product]]:
        return self._visible().where(Product.status == "activo")

    def published_page(
        self,
        category_slug: str | None,
        subcategory: str | None,
        offset: int,
        limit: int,
        image_first: bool,
    ) -> tuple[list[Product], int]:
        stmt = self._published_in(category_slug, subcategory)
        total = self._db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        items = self._db.scalars(
            stmt.order_by(*self._store_order(image_first)).offset(offset).limit(limit)
        ).all()
        return list(items), total

    def published_list(
        self, category_slug: str | None, subcategory: str | None, image_first: bool
    ) -> list[Product]:
        """Todos los publicados de la categoría (para filtrar por edad en Python)."""
        stmt = self._published_in(category_slug, subcategory)
        return list(self._db.scalars(stmt.order_by(*self._store_order(image_first))))

    def _published_in(
        self, category_slug: str | None, subcategory: str | None
    ) -> Select[tuple[Product]]:
        stmt = self._published()
        if category_slug:
            stmt = stmt.join(Product.category).where(Category.slug == category_slug)
        if subcategory:
            stmt = stmt.where(Product.subcategory == subcategory)
        return stmt

    @staticmethod
    def _store_order(image_first: bool) -> list:
        order: list = [Product.position, Product.id]
        if image_first:
            order.insert(0, Product.image_url.is_(None))
        return order

    def published_by_slug(self, slug: str) -> Product | None:
        return self._db.scalar(self._published().where(Product.slug == slug))

    def published_summary(self) -> list[tuple[int, str | None, str | None, list[str]]]:
        """(category_id, subcategoría, foto, tallas) de cada publicado, en orden de catálogo."""
        rows = self._db.execute(
            select(Product.category_id, Product.subcategory, Product.image_url, Product.sizes)
            .where(Product.deleted_at.is_(None), Product.status == "activo")
            .order_by(Product.position, Product.id)
        ).all()
        return [tuple(r) for r in rows]

    def get_by_slug(self, slug: str, include_deleted: bool = False) -> Product | None:
        stmt = select(Product).where(Product.slug == slug)
        if not include_deleted:
            stmt = stmt.where(Product.deleted_at.is_(None))
        return self._db.scalar(stmt)

    def count(self) -> int:
        return self._db.scalar(select(func.count()).select_from(Product)) or 0

    def slug_taken(self, slug: str) -> bool:
        return self._db.scalar(select(Product.id).where(Product.slug == slug)) is not None

    def min_position(self) -> int:
        return self._db.scalar(select(func.min(Product.position))) or 0

    def add(self, product: Product) -> None:
        self._db.add(product)

    def in_category(self, category_id: int, include_deleted: bool = False) -> list[Product]:
        stmt = select(Product).where(Product.category_id == category_id)
        if not include_deleted:
            stmt = stmt.where(Product.deleted_at.is_(None))
        return list(self._db.scalars(stmt))

    def all_visible(self) -> list[Product]:
        return list(self._db.scalars(self._visible().order_by(Product.position, Product.id)))

    def add_all(self, products: list[Product]) -> None:
        self._db.add_all(products)

    def save(self) -> None:
        self._db.commit()


class CategoryRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def all(self) -> list[Category]:
        return list(self._db.scalars(select(Category).order_by(Category.position, Category.id)))

    def by_slug(self) -> dict[str, Category]:
        return {c.slug: c for c in self.all()}

    def add(self, category: Category) -> None:
        self._db.add(category)
        self._db.flush()

    def get(self, slug: str) -> Category | None:
        return self._db.scalar(select(Category).where(Category.slug == slug))

    def delete(self, category: Category) -> None:
        self._db.delete(category)

    def save(self) -> None:
        self._db.commit()
