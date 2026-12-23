"""Admin: categorías, banners, configuración, pedidos e importación desde Excel."""

from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, UploadFile, status
from fastapi.responses import FileResponse

from app.api.deps import (
    BannerServiceDep,
    CategoryServiceDep,
    ImportServiceDep,
    OrderServiceDep,
    SettingsServiceDep,
    get_current_user,
)
from app.api.uploads import read_upload
from app.schemas.category import AdminCategoryOut, CategoryInput, OrderRequest
from app.schemas.content import BannerInput, BannerOut, StoreSettingsData
from app.schemas.order import AdminOrderDetail, AdminOrderPage, OrderPatch, OrderStatus
from app.services.import_service import MAX_BYTES as IMPORT_MAX_BYTES
from app.services.import_service import ImportResult

router = APIRouter(prefix="/admin", dependencies=[Depends(get_current_user)])

XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


# ---- Categorías ----
@router.get("/categorias", response_model=list[AdminCategoryOut], tags=["admin · categorías"])
def list_categories(service: CategoryServiceDep) -> list[AdminCategoryOut]:
    return service.list_all()


@router.post(
    "/categorias",
    response_model=AdminCategoryOut,
    status_code=status.HTTP_201_CREATED,
    tags=["admin · categorías"],
)
def create_category(body: CategoryInput, service: CategoryServiceDep) -> AdminCategoryOut:
    return service.create(body)


@router.put("/categorias/orden", response_model=list[AdminCategoryOut], tags=["admin · categorías"])
def reorder_categories(body: OrderRequest, service: CategoryServiceDep) -> list[AdminCategoryOut]:
    return service.reorder(body.ids)


@router.put("/categorias/{slug}", response_model=AdminCategoryOut, tags=["admin · categorías"])
def update_category(
    slug: str, body: CategoryInput, service: CategoryServiceDep
) -> AdminCategoryOut:
    return service.update(slug, body)


@router.delete(
    "/categorias/{slug}", status_code=status.HTTP_204_NO_CONTENT, tags=["admin · categorías"]
)
def delete_category(slug: str, service: CategoryServiceDep) -> None:
    service.delete(slug)


# ---- Banners ----
@router.get("/banners", response_model=list[BannerOut], tags=["admin · banners"])
def list_banners(service: BannerServiceDep) -> list[BannerOut]:
    return service.list_all()


@router.post(
    "/banners",
    response_model=BannerOut,
    status_code=status.HTTP_201_CREATED,
    tags=["admin · banners"],
)
def create_banner(body: BannerInput, service: BannerServiceDep) -> BannerOut:
    return service.create(body)


@router.put("/banners/orden", response_model=list[BannerOut], tags=["admin · banners"])
def reorder_banners(body: OrderRequest, service: BannerServiceDep) -> list[BannerOut]:
    return service.reorder(body.ids)


@router.put("/banners/{banner_id}", response_model=BannerOut, tags=["admin · banners"])
def update_banner(banner_id: int, body: BannerInput, service: BannerServiceDep) -> BannerOut:
    return service.update(banner_id, body)


@router.delete(
    "/banners/{banner_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["admin · banners"]
)
def delete_banner(banner_id: int, service: BannerServiceDep) -> None:
    service.delete(banner_id)


# ---- Configuración ----
@router.get("/configuracion", response_model=StoreSettingsData, tags=["admin · configuración"])
def get_store_settings(service: SettingsServiceDep) -> StoreSettingsData:
    return service.get()


@router.put("/configuracion", response_model=StoreSettingsData, tags=["admin · configuración"])
def update_store_settings(
    body: StoreSettingsData, service: SettingsServiceDep
) -> StoreSettingsData:
    return service.update(body)


# ---- Pedidos ----
@router.get("/pedidos", response_model=AdminOrderPage, tags=["admin · pedidos"])
def list_orders(
    service: OrderServiceDep,
    estado: OrderStatus | None = None,
    q: Annotated[str, Query(max_length=60)] = "",
    pagina: Annotated[int, Query(ge=1)] = 1,
    por_pagina: Annotated[int, Query(ge=1, le=100)] = 20,
) -> AdminOrderPage:
    return service.list_orders(estado, q, pagina, por_pagina)


@router.get("/pedidos/{code}", response_model=AdminOrderDetail, tags=["admin · pedidos"])
def get_order(code: str, service: OrderServiceDep) -> AdminOrderDetail:
    return service.detail(code)


@router.patch("/pedidos/{code}", response_model=AdminOrderDetail, tags=["admin · pedidos"])
def update_order(code: str, body: OrderPatch, service: OrderServiceDep) -> AdminOrderDetail:
    return service.update(code, body)


@router.get("/pedidos/{code}/voucher", tags=["admin · pedidos"])
def order_voucher(code: str, service: OrderServiceDep) -> FileResponse:
    # Privado: nunca se cachea en proxies compartidos.
    return FileResponse(
        service.voucher(code), media_type="image/webp", headers={"Cache-Control": "private"}
    )


# ---- Excel ----
def _xlsx(content: bytes, filename: str) -> Response:
    return Response(
        content,
        media_type=XLSX,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/importar/plantilla", tags=["admin · excel"])
def import_template(service: ImportServiceDep) -> Response:
    return _xlsx(service.template(), "plantilla-productos-baby-katlyn.xlsx")


@router.get("/importar/exportar", tags=["admin · excel"])
def export_catalog(service: ImportServiceDep) -> Response:
    return _xlsx(service.export(), "productos-baby-katlyn.xlsx")


@router.post("/importar", response_model=ImportResult, tags=["admin · excel"])
def import_catalog(
    archivo: UploadFile, service: ImportServiceDep, aplicar: bool = False
) -> ImportResult:
    """Sin `aplicar` solo devuelve la vista previa; con `aplicar=true` guarda las filas válidas."""
    return service.run(read_upload(archivo, IMPORT_MAX_BYTES), apply=aplicar)
