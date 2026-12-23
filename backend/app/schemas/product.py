from typing import Literal

from pydantic import Field, field_validator

from app.schemas.base import CamelModel, is_safe_link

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


class ProductPatch(CamelModel):
    """Cambios rápidos desde la tabla del admin. Solo se aplica lo que venga."""

    status: ProductStatus | None = None
    exclusive: bool | None = None


class SalePriceRequest(CamelModel):
    # null quita la rebaja. El servicio valida que sea mayor que 0 y menor que el precio original,
    # para responder con un mensaje que la dueña entienda.
    sale_price: float | None = None


def _clean(value: str | None) -> str | None:
    value = (value or "").strip()
    return value or None


class ProductInput(CamelModel):
    """Crear o editar un producto desde el formulario del admin."""

    name: str = Field(min_length=2, max_length=200)
    code: str | None = Field(default=None, max_length=30)
    category_slug: str = Field(min_length=1, max_length=60)
    subcategory: str | None = Field(default=None, max_length=80)
    price: float = Field(gt=0, le=100_000)
    # Precio anterior (tachado). Debe ser mayor que el precio.
    compare_at: float | None = Field(default=None, gt=0, le=100_000)
    sizes: list[str] = Field(default_factory=list, max_length=40)
    material: str | None = Field(default=None, max_length=120)
    image_url: str | None = Field(default=None, max_length=300)
    exclusive: bool = False
    status: ProductStatus = "activo"

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        return " ".join(v.split())

    @field_validator("code", "subcategory", "material", "image_url")
    @classmethod
    def _optional(cls, v: str | None) -> str | None:
        return _clean(v)

    @field_validator("code")
    @classmethod
    def _code(cls, v: str | None) -> str | None:
        return v.upper() if v else v

    @field_validator("sizes")
    @classmethod
    def _sizes(cls, v: list[str]) -> list[str]:
        seen: list[str] = []
        for size in (" ".join(s.split()) for s in v):
            if size and size not in seen and len(size) <= 60:
                seen.append(size)
        return seen

    @field_validator("image_url")
    @classmethod
    def _image(cls, v: str | None) -> str | None:
        if v and not is_safe_link(v):
            raise ValueError("La foto debe ser una ruta del sitio o una URL https.")
        return v


class MediaOut(CamelModel):
    url: str
