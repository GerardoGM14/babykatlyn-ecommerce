from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session


class HealthRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def database_is_up(self) -> bool:
        try:
            self._db.execute(text("SELECT 1"))
            return True
        except SQLAlchemyError:
            return False
