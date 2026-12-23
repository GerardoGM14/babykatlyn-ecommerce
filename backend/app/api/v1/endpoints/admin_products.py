from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.api.deps import ProductServiceDep, get_current_user
from app.schemas.product import (
    AdminProductOut,
    CategoryOption,
    ProductPage,
    ProductPatch,
    SalePriceRequest,
    StatusFilter,
)

# Todo lo de /admin exige sesión iniciada.
router = APIRouter(prefix="/admin", dependencies=[Depends(get_current_user)])


@router.get("/productos", response_model=ProductPage)
def list_products(
    service: ProductServiceDep,
    pagina: Annotated[int, Query(ge=1)] = 1,
    por_pagina: Annotated[int, Query(ge=1, le=100)] = 10,
    q: Annotated[str, Query(max_length=100)] = "",
    categoria: Annotated[str, Query(max_length=60)] = "",
    estado: StatusFilter = "todos",
) -> ProductPage:
    return service.list_products(pagina, por_pagina, q, categoria, estado)


@router.get("/productos/sin-foto", response_model=ProductPage)
def products_without_photo(
    service: ProductServiceDep, limite: Annotated[int, Query(ge=1, le=50)] = 5
) -> ProductPage:
    return service.without_photo(limite)


@router.get("/categorias", response_model=list[CategoryOption])
def categories(service: ProductServiceDep) -> list[CategoryOption]:
    return service.categories()


@router.patch("/productos/{slug}", response_model=AdminProductOut)
def update_product(slug: str, body: ProductPatch, service: ProductServiceDep) -> AdminProductOut:
    return service.update(slug, body)


@router.put("/productos/{slug}/rebaja", response_model=AdminProductOut)
def set_sale_price(
    slug: str, body: SalePriceRequest, service: ProductServiceDep
) -> AdminProductOut:
    return service.set_sale_price(slug, body.sale_price)


@router.delete("/productos/{slug}", response_model=AdminProductOut)
def delete_product(slug: str, service: ProductServiceDep) -> AdminProductOut:
    return service.remove(slug)


@router.post("/productos/{slug}/restaurar", response_model=AdminProductOut)
def restore_product(slug: str, service: ProductServiceDep) -> AdminProductOut:
    return service.restore(slug)
