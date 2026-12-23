import math
from collections.abc import Callable
from datetime import UTC, datetime
from decimal import ROUND_HALF_UP, Decimal

from app.core.errors import InvalidDataError, NotFoundError
from app.core.text import normalize, slugify
from app.models import Product
from app.repositories.product_repository import (
    CategoryRepository,
    ProductFilter,
    ProductRepository,
)
from app.schemas.product import (
    AdminProductOut,
    ProductInput,
    ProductPage,
    ProductPatch,
    StatusFilter,
)

CENT = Decimal("0.01")


def search_text_for(name: str, code: str | None, subcategory: str | None) -> str:
    return normalize(" ".join(part for part in (name, code, subcategory) if part))


def to_admin_product(p: Product) -> AdminProductOut:
    return AdminProductOut(
        id=p.slug,
        code=p.code,
        name=p.name,
        category_slug=p.category.slug,
        category_name=p.category.short_name,
        subcategory=p.subcategory,
        image_url=p.image_url,
        price=float(p.price),
        compare_at=float(p.compare_at) if p.compare_at is not None else None,
        sizes=list(p.sizes),
        material=p.material,
        exclusive=p.exclusive,
        status=p.status,  # type: ignore[arg-type]
    )


class ProductService:
    def __init__(self, products: ProductRepository, categories: CategoryRepository) -> None:
        self._products = products
        self._categories = categories

    def list_products(
        self, page: int, page_size: int, search: str, category: str, status: StatusFilter
    ) -> ProductPage:
        f = ProductFilter(search=normalize(search.strip()), category=category, status=status)
        items, total = self._products.page(f, offset=(page - 1) * page_size, limit=page_size)
        return ProductPage(items=[to_admin_product(p) for p in items], total=total)

    def without_photo(self, limit: int) -> ProductPage:
        items, total = self._products.page(ProductFilter(status="sin-foto"), offset=0, limit=limit)
        return ProductPage(items=[to_admin_product(p) for p in items], total=total)

    def _get(self, slug: str) -> Product:
        product = self._products.get_by_slug(slug)
        if product is None:
            raise NotFoundError("El producto ya no existe.")
        return product

    def update(self, slug: str, patch: ProductPatch) -> AdminProductOut:
        product = self._get(slug)
        if patch.status is not None:
            product.status = patch.status
        if patch.exclusive is not None:
            product.exclusive = patch.exclusive
        self._products.save()
        return to_admin_product(product)

    def set_sale_price(self, slug: str, sale_price: float | None) -> AdminProductOut:
        """El precio original pasa a mostrarse tachado. Con None se quita la rebaja."""
        product = self._get(slug)
        original = product.compare_at if product.compare_at is not None else product.price
        if sale_price is None:
            product.price, product.compare_at = original, None
        else:
            new_price = (
                Decimal(str(sale_price)).quantize(CENT, rounding=ROUND_HALF_UP)
                if math.isfinite(sale_price)
                else None
            )
            if new_price is None or not (0 < new_price < original):
                raise InvalidDataError(
                    f"El precio rebajado debe ser mayor que 0 y menor que S/ {original:.2f}."
                )
            product.price, product.compare_at = new_price, original
        self._products.save()
        return to_admin_product(product)

    def remove(self, slug: str) -> AdminProductOut:
        """Borrado lógico: desaparece del admin y de la tienda, pero se puede restaurar."""
        product = self._get(slug)
        product.deleted_at = datetime.now(UTC)
        self._products.save()
        return to_admin_product(product)

    def restore(self, slug: str) -> AdminProductOut:
        product = self._products.get_by_slug(slug, include_deleted=True)
        if product is None:
            raise NotFoundError("El producto ya no existe.")
        product.deleted_at = None
        self._products.save()
        return to_admin_product(product)


def unique_slug(base: str, taken: Callable[[str], bool]) -> str:
    base = (base or "producto")[:150].strip("-") or "producto"
    slug, n = base, 2
    while taken(slug):
        slug, n = f"{base}-{n}", n + 1
    return slug


class ProductEditor:
    """Formulario de producto del admin: crear y editar con todas sus propiedades."""

    def __init__(self, products: ProductRepository, categories: CategoryRepository) -> None:
        self._products = products
        self._categories = categories

    def get(self, slug: str) -> AdminProductOut:
        product = self._products.get_by_slug(slug)
        if product is None:
            raise NotFoundError("El producto ya no existe.")
        return to_admin_product(product)

    def _apply(self, product: Product, data: ProductInput) -> None:
        category = self._categories.get(data.category_slug)
        if category is None:
            raise InvalidDataError("Elige una categoría válida.")
        if data.subcategory and data.subcategory not in category.subcategories:
            raise InvalidDataError(
                f"«{data.subcategory}» no es una subcategoría de {category.name}."
            )
        if data.compare_at is not None and data.compare_at <= data.price:
            raise InvalidDataError("El precio anterior debe ser mayor que el precio de venta.")

        product.name = data.name
        product.code = data.code
        product.category_id = category.id
        product.category = category
        product.subcategory = data.subcategory
        product.price = Decimal(str(data.price)).quantize(CENT, rounding=ROUND_HALF_UP)
        product.compare_at = (
            Decimal(str(data.compare_at)).quantize(CENT, rounding=ROUND_HALF_UP)
            if data.compare_at is not None
            else None
        )
        product.sizes = data.sizes
        product.material = data.material
        product.image_url = data.image_url
        product.exclusive = data.exclusive
        product.status = data.status
        product.search_text = search_text_for(data.name, data.code, data.subcategory)

    def create(self, data: ProductInput) -> AdminProductOut:
        base = slugify(f"{data.name} {data.code or ''}")
        product = Product(
            slug=unique_slug(base, self._products.slug_taken),
            # Los nuevos aparecen primero en el catálogo.
            position=self._products.min_position() - 1,
            source="admin",
        )
        self._apply(product, data)
        self._products.add(product)
        self._products.save()
        return to_admin_product(product)

    def update(self, slug: str, data: ProductInput) -> AdminProductOut:
        product = self._products.get_by_slug(slug)
        if product is None:
            raise NotFoundError("El producto ya no existe.")
        self._apply(product, data)
        self._products.save()
        return to_admin_product(product)
