"""Categorías desde el admin: nombres, rango de edad, subcategorías y orden en el menú."""

from collections import Counter

from app.core.errors import InvalidDataError, NotFoundError
from app.core.text import normalize, slugify
from app.models import Category
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.schemas.category import (
    AdminCategoryOut,
    AdminSubcategoryOut,
    CategoryInput,
    SubcategoryInput,
)
from app.services.product_service import search_text_for, unique_slug


class CategoryService:
    def __init__(self, categories: CategoryRepository, products: ProductRepository) -> None:
        self._categories = categories
        self._products = products

    def _out(self, category: Category) -> AdminCategoryOut:
        products = self._products.in_category(category.id)
        counts = Counter(p.subcategory for p in products)
        return AdminCategoryOut(
            slug=category.slug,
            name=category.name,
            short_name=category.short_name,
            age_range=category.age_range,
            is_clothing=category.is_clothing,
            product_count=len(products),
            subcategories=[
                AdminSubcategoryOut(name=name, product_count=counts[name])
                for name in category.subcategories
            ],
        )

    def _get(self, slug: str) -> Category:
        category = self._categories.get(slug)
        if category is None:
            raise NotFoundError("La categoría ya no existe.")
        return category

    def list_all(self) -> list[AdminCategoryOut]:
        return [self._out(c) for c in self._categories.all()]

    @staticmethod
    def _names(subcategories: list[SubcategoryInput]) -> list[str]:
        names = [s.name for s in subcategories]
        repeated = [n for n, c in Counter(normalize(n) for n in names).items() if c > 1]
        if repeated:
            raise InvalidDataError("Hay subcategorías repetidas.")
        return names

    def create(self, data: CategoryInput) -> AdminCategoryOut:
        categories = self._categories.all()
        category = Category(
            slug=unique_slug(slugify(data.name), lambda s: self._categories.get(s) is not None),
            name=data.name,
            short_name=data.short_name,
            age_range=data.age_range,
            is_clothing=data.is_clothing,
            subcategories=self._names(data.subcategories),
            position=max((c.position for c in categories), default=-1) + 1,
        )
        self._categories.add(category)
        self._categories.save()
        return self._out(category)

    def update(self, slug: str, data: CategoryInput) -> AdminCategoryOut:
        category = self._get(slug)
        names = self._names(data.subcategories)
        old = list(category.subcategories)
        renames = {
            s.previous_name: s.name
            for s in data.subcategories
            if s.previous_name and s.previous_name in old and s.previous_name != s.name
        }
        kept = set(names) | set(renames)
        products = self._products.in_category(category.id)

        removed_in_use = [
            name
            for name in old
            if name not in kept and any(p.subcategory == name for p in products)
        ]
        if removed_in_use:
            count = sum(p.subcategory in removed_in_use for p in products)
            raise InvalidDataError(
                f"No puedes quitar «{removed_in_use[0]}»: tiene productos ({count}). "
                "Muévelos a otra subcategoría primero."
            )

        for product in self._products.in_category(category.id, include_deleted=True):
            if product.subcategory in renames:
                product.subcategory = renames[product.subcategory]
                product.search_text = search_text_for(
                    product.name, product.code, product.subcategory
                )

        category.name = data.name
        category.short_name = data.short_name
        category.age_range = data.age_range
        category.is_clothing = data.is_clothing
        category.subcategories = names
        self._categories.save()
        return self._out(category)

    def reorder(self, slugs: list[str]) -> list[AdminCategoryOut]:
        categories = self._categories.by_slug()
        if sorted(slugs) != sorted(categories):
            raise InvalidDataError("El orden debe incluir todas las categorías una sola vez.")
        for position, slug in enumerate(slugs):
            categories[slug].position = position
        self._categories.save()
        return self.list_all()

    def delete(self, slug: str) -> None:
        category = self._get(slug)
        if self._products.in_category(category.id, include_deleted=True):
            raise InvalidDataError(
                "Solo se puede eliminar una categoría sin productos (ni eliminados)."
            )
        self._categories.delete(category)
        self._categories.save()
