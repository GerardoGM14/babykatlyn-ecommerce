"""Catálogo público: lo que ve la clienta. Refleja al momento los cambios del admin
(ocultar, eliminar, rebajar, marcar exclusivo)."""

from collections import defaultdict

from app.core.errors import NotFoundError
from app.core.text import slugify
from app.models import Product
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.schemas.catalog import StoreCategory, StoreProduct, StoreProductPage, StoreSubcategory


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
        for category_id, subcategory, image_url in self._products.published_summary():
            key = (category_id, subcategory)
            counts[key] += 1
            if image_url and key not in images:
                images[key] = image_url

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
    ) -> StoreProductPage:
        subcategory = None
        if subcategory_slug:
            category = self._categories.by_slug().get(category_slug or "")
            names = {slugify(n): n for n in category.subcategories} if category else {}
            subcategory = names.get(subcategory_slug)
            if subcategory is None:
                return StoreProductPage(items=[], total=0, page=page, page_size=page_size)

        items, total = self._products.published_page(
            category_slug, subcategory, (page - 1) * page_size, page_size, image_first
        )
        return StoreProductPage(
            items=[to_store_product(p) for p in items], total=total, page=page, page_size=page_size
        )

    def product(self, slug: str) -> StoreProduct:
        product = self._products.published_by_slug(slug)
        if product is None:
            raise NotFoundError("Este producto ya no está disponible.")
        return to_store_product(product)
