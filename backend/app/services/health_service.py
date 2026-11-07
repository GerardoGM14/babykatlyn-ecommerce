from typing import Protocol

from app.core.config import Settings
from app.schemas.health import HealthResponse


class DatabaseProbe(Protocol):
    def database_is_up(self) -> bool: ...


class HealthService:
    def __init__(self, settings: Settings, probe: DatabaseProbe) -> None:
        self._settings = settings
        self._probe = probe

    def check(self) -> HealthResponse:
        db_up = self._probe.database_is_up()
        return HealthResponse(
            status="ok" if db_up else "degraded",
            app=self._settings.app_name,
            environment=self._settings.environment,
            database="up" if db_up else "down",
        )
