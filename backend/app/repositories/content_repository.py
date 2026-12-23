from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Banner, StoreSettings


class ContentRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    # ---- Banners ----
    def banners(self, only_active: bool = False) -> list[Banner]:
        stmt = select(Banner).order_by(Banner.position, Banner.id)
        if only_active:
            stmt = stmt.where(Banner.active.is_(True))
        return list(self._db.scalars(stmt))

    def banner(self, banner_id: int) -> Banner | None:
        return self._db.get(Banner, banner_id)

    def add(self, obj: Banner | StoreSettings) -> None:
        self._db.add(obj)

    def delete(self, banner: Banner) -> None:
        self._db.delete(banner)

    # ---- Configuración (una sola fila) ----
    def settings(self) -> StoreSettings | None:
        return self._db.get(StoreSettings, 1)

    def save(self) -> None:
        self._db.commit()
