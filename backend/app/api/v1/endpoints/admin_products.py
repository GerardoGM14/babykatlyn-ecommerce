from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, UploadFile, status

from app.api.deps import MediaDep, ProductEditorDep, ProductServiceDep, get_current_user
from app.api.uploads import read_upload
from app.schemas.product import (
    AdminProductOut,
    MediaOut,
    ProductInput,
    ProductPage,
    ProductPatch,
    SalePriceRequest,
    StatusFilter,
)
from app.services.media_service import MAX_BYTES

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


@router.post("/productos", response_model=AdminProductOut, status_code=status.HTTP_201_CREATED)
def create_product(body: ProductInput, editor: ProductEditorDep) -> AdminProductOut:
    return editor.create(body)


@router.get("/productos/{slug}", response_model=AdminProductOut)
def get_product(slug: str, editor: ProductEditorDep) -> AdminProductOut:
    return editor.get(slug)


@router.put("/productos/{slug}", response_model=AdminProductOut)
def edit_product(slug: str, body: ProductInput, editor: ProductEditorDep) -> AdminProductOut:
    return editor.update(slug, body)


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


@router.post("/media", response_model=MediaOut, status_code=status.HTTP_201_CREATED)
def upload_image(
    archivo: UploadFile, media: MediaDep, carpeta: Literal["productos", "banners"] = "productos"
) -> MediaOut:
    """Sube una foto (producto o banner) y devuelve su URL pública en WebP."""
    return MediaOut(url=media.save_public(read_upload(archivo, MAX_BYTES), carpeta))
