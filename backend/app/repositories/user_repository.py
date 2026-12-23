from datetime import datetime

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import User, UserSession


class UserRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def get_by_email(self, email: str) -> User | None:
        return self._db.scalar(select(User).where(User.email == email))

    def count(self) -> int:
        return self._db.scalar(select(func.count()).select_from(User)) or 0

    def add(self, user: User) -> None:
        self._db.add(user)
        self._db.commit()

    def add_session(self, session: UserSession) -> None:
        self._db.add(session)
        self._db.commit()

    def get_session(self, token_hash: str, now: datetime) -> UserSession | None:
        return self._db.scalar(
            select(UserSession).where(
                UserSession.token_hash == token_hash, UserSession.expires_at > now
            )
        )

    def delete_session(self, token_hash: str) -> None:
        self._db.execute(delete(UserSession).where(UserSession.token_hash == token_hash))
        self._db.commit()

    def delete_expired_sessions(self, now: datetime) -> None:
        self._db.execute(delete(UserSession).where(UserSession.expires_at <= now))
        self._db.commit()
