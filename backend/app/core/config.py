from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Baby Katlyn API"
    environment: str = "development"
    api_prefix: str = "/api/v1"
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:8080"]
    maintenance_mode: bool = False
    log_level: str = "INFO"
    database_url: str = "postgresql+psycopg://katlyn:katlyn@localhost:5432/babykatlyn"
    database_echo: bool = False

    # Cuenta de administración que se crea en la carga inicial si aún no hay usuarios.
    admin_email: str | None = None
    admin_password: str | None = None
    admin_name: str = "Administradora"

    # Sesión del panel: cookie httpOnly con un token aleatorio (en la base solo se guarda su hash).
    session_cookie_name: str = "bk_admin_session"
    session_days: int = 7

    # Fotos subidas desde el admin y vouchers de pago. En Docker es un volumen.
    # public/ se sirve en {api_prefix}/media; private/ (vouchers) solo con sesión del panel.
    media_dir: str = "/data/media"

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def media_url(self) -> str:
        return f"{self.api_prefix}/media"


@lru_cache
def get_settings() -> Settings:
    return Settings()
