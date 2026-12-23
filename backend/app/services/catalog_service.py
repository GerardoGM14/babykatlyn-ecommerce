"""Catálogo público: lo que ve la clienta. Refleja al momento los cambios del admin
(ocultar, eliminar, rebajar, marcar exclusivo)."""

from collections import defaultdict

from app.core.ages import filters_for, matches
from app.core.errors import NotFoundError
from app.core.text import slugify
from app.models import Product
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.schemas.catalog import (
    StoreAgeFilter,
    StoreCategory,
    StoreProduct,
    StoreProductPage,
    StoreSubcategory,
)


def to_store_product(p: Product) -> StoreProduct:
    return StoreProduct(
        slug=p.slug,
        code=p.code,
        name=p.name,
        category_slug=p.category.slug,
        category_name=p.category.name,
        subcategory=p.subcategory,
        price=float(p.price),
        compare_at=float(p.compare_at) if p.compare_at is not None else None,
        sizes=list(p.sizes),
        material=p.material,
        image_url=p.image_url,
        exclusive=p.exclusive,
        is_clothing=p.category.is_clothing,
        age_range=p.category.age_range,
        in_stock=True,
    )


class CatalogService:
    def __init__(self, products: ProductRepository, categories: CategoryRepository) -> None:
        self._products = products
        self._categories = categories

    def categories(self) -> list[StoreCategory]:
        counts: dict[tuple[int, str | None], int] = defaultdict(int)
        images: dict[tuple[int, str | None], str] = {}
        sizes_by_category: dict[int, list[list[str]]] = defaultdict(list)
        for category_id, subcategory, image_url, sizes in self._products.published_summary():
            key = (category_id, subcategory)
            counts[key] += 1
            sizes_by_category[category_id].append(sizes)
            if image_url and key not in images:
                images[key] = image_url

        def age_filters(category_id: int, age_range: str | None) -> list[StoreAgeFilter]:
            products = sizes_by_category[category_id]
            return [
                StoreAgeFilter(
                    slug=f.slug,
                    label=f.label,
                    product_count=sum(matches(sizes, f.range) for sizes in products),
                )
                for f in filters_for(age_range)
            ]

        return [
            StoreCategory(
                slug=c.slug,
                name=c.name,
                short_name=c.short_name,
                is_clothing=c.is_clothing,
                age_range=c.age_range,
                subcategories=[
                    StoreSubcategory(
                        slug=slugify(name),
                        name=name,
                        image_url=images.get((c.id, name)),
                        product_count=counts[(c.id, name)],
                    )
                    for name in c.subcategories
                ],
                age_filters=age_filters(c.id, c.age_range),
            )
            for c in self._categories.all()
        ]

    def products(
        self,
        category_slug: str | None,
        subcategory_slug: str | None,
        page: int,
        page_size: int,
        image_first: bool,
        age_slug: str | None = None,
    ) -> StoreProductPage:
        empty = StoreProductPage(items=[], total=0, page=page, page_size=page_size)
        category = self._categories.by_slug().get(category_slug or "")
        subcategory = None
        if subcategory_slug:
            names = {slugify(n): n for n in category.subcategories} if category else {}
            subcategory = names.get(subcategory_slug)
            if subcategory is None:
                return empty

        offset = (page - 1) * page_size
        if age_slug:
            age = next(
                (
                    f
                    for f in filters_for(category.age_range if category else None)
                    if f.slug == age_slug
                ),
                None,
            )
            if age is None:
                return empty
            # Las tallas son texto libre: el filtro por edad se hace en Python (catálogo chico).
            found = [
                p
                for p in self._products.published_list(category_slug, subcategory, image_first)
                if matches(p.sizes, age.range)
            ]
            items, total = found[offset : offset + page_size], len(found)
        else:
            items, total = self._products.published_page(
                category_slug, subcategory, offset, page_size, image_first
            )
        return StoreProductPage(
            items=[to_store_product(p) for p in items], total=total, page=page, page_size=page_size
        )

    def product(self, slug: str) -> StoreProduct:
        product = self._products.published_by_slug(slug)
        if product is None:
            raise NotFoundError("Este producto ya no está disponible.")
        return to_store_product(product)
