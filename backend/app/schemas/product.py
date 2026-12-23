from typing import Literal

from app.schemas.base import CamelModel

ProductStatus = Literal["activo", "oculto"]
StatusFilter = Literal["todos", "activos", "ocultos", "exclusivos", "rebajados", "sin-foto"]


class AdminProductOut(CamelModel):
    # El slug es el identificador público (el admin ya lo usaba como id).
    id: str
    code: str | None
    name: str
    category_slug: str
    category_name: str
    subcategory: str | None
    image_url: str | None
    price: float
    compare_at: float | None
    sizes: list[str]
    material: str | None
    exclusive: bool
    status: ProductStatus


class ProductPage(CamelModel):
    items: list[AdminProductOut]
    total: int


class CategoryOption(CamelModel):
    slug: str
    name: str


class ProductPatch(CamelModel):
    """Cambios rápidos desde la tabla del admin. Solo se aplica lo que venga."""

    status: ProductStatus | None = None
    exclusive: bool | None = None


class SalePriceRequest(CamelModel):
    # null quita la rebaja. El servicio valida que sea mayor que 0 y menor que el precio original,
    # para responder con un mensaje que la dueña entienda.
    sale_price: float | None = None
