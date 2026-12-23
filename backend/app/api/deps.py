from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.db.session import get_db
from app.repositories.content_repository import ContentRepository
from app.repositories.health_repository import HealthRepository
from app.repositories.order_repository import OrderRepository
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserOut
from app.services.auth_service import AuthService
from app.services.catalog_service import CatalogService
from app.services.category_service import CategoryService
from app.services.content_service import BannerService, SettingsService
from app.services.health_service import HealthService
from app.services.import_service import ImportService
from app.services.media_service import MediaStorage
from app.services.order_service import OrderService
from app.services.product_service import ProductEditor, ProductService


def get_app_settings(request: Request) -> Settings:
    """La configuración con la que se creó la app (create_app), también en las pruebas."""
    return request.app.state.settings


SettingsDep = Annotated[Settings, Depends(get_app_settings)]
DbSession = Annotated[Session, Depends(get_db)]


# ---- Health ----
def get_health_repository(db: DbSession) -> HealthRepository:
    return HealthRepository(db)


def get_health_service(
    settings: SettingsDep,
    repository: Annotated[HealthRepository, Depends(get_health_repository)],
) -> HealthService:
    return HealthService(settings, repository)


HealthServiceDep = Annotated[HealthService, Depends(get_health_service)]


# ---- Autenticación ----
def get_auth_service(settings: SettingsDep, db: DbSession) -> AuthService:
    return AuthService(UserRepository(db), session_days=settings.session_days)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]


def get_session_token(request: Request, settings: SettingsDep) -> str | None:
    return request.cookies.get(settings.session_cookie_name)


SessionTokenDep = Annotated[str | None, Depends(get_session_token)]


def get_current_user(service: AuthServiceDep, token: SessionTokenDep) -> UserOut:
    return service.current_user(token)


CurrentUser = Annotated[UserOut, Depends(get_current_user)]


# ---- Catálogo ----
def get_product_service(db: DbSession) -> ProductService:
    return ProductService(ProductRepository(db), CategoryRepository(db))


ProductServiceDep = Annotated[ProductService, Depends(get_product_service)]


def get_catalog_service(db: DbSession) -> CatalogService:
    return CatalogService(ProductRepository(db), CategoryRepository(db))


CatalogServiceDep = Annotated[CatalogService, Depends(get_catalog_service)]


def get_product_editor(db: DbSession) -> ProductEditor:
    return ProductEditor(ProductRepository(db), CategoryRepository(db))


ProductEditorDep = Annotated[ProductEditor, Depends(get_product_editor)]


def get_category_service(db: DbSession) -> CategoryService:
    return CategoryService(CategoryRepository(db), ProductRepository(db))


CategoryServiceDep = Annotated[CategoryService, Depends(get_category_service)]


def get_import_service(db: DbSession) -> ImportService:
    return ImportService(ProductRepository(db), CategoryRepository(db))


ImportServiceDep = Annotated[ImportService, Depends(get_import_service)]


# ---- Contenido y archivos ----
def get_media(settings: SettingsDep) -> MediaStorage:
    return MediaStorage(settings.media_dir, settings.media_url)


MediaDep = Annotated[MediaStorage, Depends(get_media)]


def get_banner_service(db: DbSession) -> BannerService:
    return BannerService(ContentRepository(db))


BannerServiceDep = Annotated[BannerService, Depends(get_banner_service)]


def get_settings_service(db: DbSession) -> SettingsService:
    return SettingsService(ContentRepository(db))


SettingsServiceDep = Annotated[SettingsService, Depends(get_settings_service)]


# ---- Pedidos ----
def get_order_service(db: DbSession, media: MediaDep) -> OrderService:
    return OrderService(OrderRepository(db), ProductRepository(db), media)


OrderServiceDep = Annotated[OrderService, Depends(get_order_service)]
