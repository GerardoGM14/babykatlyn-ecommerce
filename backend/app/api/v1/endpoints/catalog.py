from typing import Annotated

from fastapi import APIRouter, Query

from app.api.deps import BannerServiceDep, CatalogServiceDep, SettingsServiceDep
from app.schemas.catalog import StoreCategory, StoreProduct, StoreProductPage
from app.schemas.content import StoreBanner, StoreSettingsData

# Público: lo consume la tienda (Astro SSR) desde la red interna de Docker.
router = APIRouter(prefix="/catalogo")


@router.get("/categorias", response_model=list[StoreCategory])
def categories(service: CatalogServiceDep) -> list[StoreCategory]:
    return service.categories()


@router.get("/productos", response_model=StoreProductPage)
def products(
    service: CatalogServiceDep,
    categoria: Annotated[str | None, Query(max_length=60)] = None,
    subcategoria: Annotated[str | None, Query(max_length=80)] = None,
    pagina: Annotated[int, Query(ge=1)] = 1,
    por_pagina: Annotated[int, Query(ge=1, le=200)] = 24,
    foto_primero: bool = False,
    edad: Annotated[str | None, Query(max_length=40)] = None,
) -> StoreProductPage:
    return service.products(categoria, subcategoria, pagina, por_pagina, foto_primero, edad)


@router.get("/productos/{slug}", response_model=StoreProduct)
def product(slug: str, service: CatalogServiceDep) -> StoreProduct:
    return service.product(slug)


@router.get("/banners", response_model=list[StoreBanner])
def banners(service: BannerServiceDep) -> list[StoreBanner]:
    return service.public()


@router.get("/configuracion", response_model=StoreSettingsData)
def store_settings(service: SettingsServiceDep) -> StoreSettingsData:
    return service.get()
