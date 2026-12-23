from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.error_handlers import register_error_handlers
from app.api.middleware import MaintenanceMiddleware
from app.api.v1.router import api_router
from app.core.config import Settings, get_settings
from app.core.logging import configure_logging


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings.log_level)

    app = FastAPI(
        title=settings.app_name,
        openapi_url=f"{settings.api_prefix}/openapi.json",
        docs_url=f"{settings.api_prefix}/docs",
    )
    app.state.settings = settings

    app.add_middleware(
        MaintenanceMiddleware,
        enabled=settings.maintenance_mode,
        health_path=f"{settings.api_prefix}/health",
        allowed=(f"{settings.api_prefix}/catalogo/configuracion",),
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Error-Reference"],
    )

    register_error_handlers(app)
    app.include_router(api_router, prefix=settings.api_prefix)

    # Fotos subidas desde el admin (productos y banners). Los vouchers (private/) no se sirven.
    public_media = Path(settings.media_dir) / "public"
    try:
        public_media.mkdir(parents=True, exist_ok=True)
    except (
        OSError
    ):  # sin permisos (p. ej. al importar la app en el CI): se crea al subir la 1.ª foto
        pass
    app.mount(
        settings.media_url, StaticFiles(directory=public_media, check_dir=False), name="media"
    )
    return app


app = create_app()
