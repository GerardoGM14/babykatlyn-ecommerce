from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.repositories.health_repository import HealthRepository
from app.services.health_service import HealthService

SettingsDep = Annotated[Settings, Depends(get_settings)]
DbSession = Annotated[Session, Depends(get_db)]


def get_health_repository(db: DbSession) -> HealthRepository:
    return HealthRepository(db)


def get_health_service(
    settings: SettingsDep,
    repository: Annotated[HealthRepository, Depends(get_health_repository)],
) -> HealthService:
    return HealthService(settings, repository)


HealthServiceDep = Annotated[HealthService, Depends(get_health_service)]
