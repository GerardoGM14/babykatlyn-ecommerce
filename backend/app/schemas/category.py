from pydantic import Field, field_validator

from app.schemas.base import CamelModel


class AdminSubcategoryOut(CamelModel):
    name: str
    product_count: int


class AdminCategoryOut(CamelModel):
    slug: str
    name: str
    short_name: str
    age_range: str | None
    is_clothing: bool
    product_count: int
    subcategories: list[AdminSubcategoryOut]


class SubcategoryInput(CamelModel):
    name: str = Field(min_length=1, max_length=80)
    # Nombre anterior si se renombró: los productos de esa subcategoría pasan al nombre nuevo.
    previous_name: str | None = Field(default=None, max_length=80)

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        return " ".join(v.split())


class CategoryInput(CamelModel):
    name: str = Field(min_length=2, max_length=120)
    short_name: str = Field(min_length=1, max_length=60)
    age_range: str | None = Field(default=None, max_length=30)
    is_clothing: bool = True
    subcategories: list[SubcategoryInput] = Field(default_factory=list, max_length=60)

    @field_validator("name", "short_name")
    @classmethod
    def _text(cls, v: str) -> str:
        return " ".join(v.split())

    @field_validator("age_range")
    @classmethod
    def _age(cls, v: str | None) -> str | None:
        return " ".join(v.split()) if v and v.strip() else None


class OrderRequest(CamelModel):
    """Nuevo orden: la lista completa de identificadores (slugs o ids) en el orden deseado."""

    ids: list[str] = Field(min_length=1, max_length=200)
