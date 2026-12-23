"""Catálogo público de la tienda (el mismo formato que usa frontend/tienda)."""

from app.schemas.base import CamelModel


class StoreSubcategory(CamelModel):
    slug: str
    name: str
    # Foto para el círculo de la portada: la del primer producto con foto.
    image_url: str | None
    product_count: int


class StoreCategory(CamelModel):
    slug: str
    name: str
    short_name: str
    is_clothing: bool
    age_range: str | None
    subcategories: list[StoreSubcategory]


class StoreProduct(CamelModel):
    slug: str
    code: str | None
    name: str
    category_slug: str
    category_name: str
    subcategory: str | None
    price: float
    compare_at: float | None
    sizes: list[str]
    material: str | None
    image_url: str | None
    exclusive: bool
    is_clothing: bool
    age_range: str | None
    in_stock: bool


class StoreProductPage(CamelModel):
    items: list[StoreProduct]
    total: int
    page: int
    page_size: int
