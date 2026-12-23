from collections.abc import Callable
from datetime import UTC, datetime, timedelta

from app.core.errors import InvalidDataError, UnauthorizedError
from app.core.security import (
    DUMMY_PASSWORD_HASH,
    hash_password,
    hash_token,
    new_session_token,
    verify_password,
)
from app.models import User, UserSession
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserOut

INVALID_CREDENTIALS = "Correo o contraseña incorrectos."


def to_user_out(user: User) -> UserOut:
    return UserOut(id=str(user.id), name=user.name, email=user.email, role=user.role)  # type: ignore[arg-type]


def utc_now() -> datetime:
    return datetime.now(UTC)


class AuthService:
    def __init__(
        self,
        users: UserRepository,
        session_days: int,
        clock: Callable[[], datetime] = utc_now,
    ) -> None:
        self._users = users
        self._session_days = session_days
        self._clock = clock

    def login(self, email: str, password: str) -> tuple[UserOut, str]:
        """Devuelve el usuario y el token de sesión (va en la cookie; en la base solo su hash)."""
        user = self._users.get_by_email(email.strip().lower())
        # Se verifica siempre, aunque el correo no exista, para no revelar qué cuentas hay.
        valid = verify_password(password, user.password_hash if user else DUMMY_PASSWORD_HASH)
        if user is None or not valid or not user.is_active:
            raise UnauthorizedError(INVALID_CREDENTIALS)

        now = self._clock()
        self._users.delete_expired_sessions(now)
        token = new_session_token()
        self._users.add_session(
            UserSession(
                user_id=user.id,
                token_hash=hash_token(token),
                expires_at=now + timedelta(days=self._session_days),
            )
        )
        return to_user_out(user), token

    def current_user(self, token: str | None) -> UserOut:
        if not token:
            raise UnauthorizedError()
        session = self._users.get_session(hash_token(token), self._clock())
        if session is None or not session.user.is_active:
            raise UnauthorizedError("Tu sesión expiró. Vuelve a iniciar sesión.")
        return to_user_out(session.user)

    def logout(self, token: str | None) -> None:
        if token:
            self._users.delete_session(hash_token(token))

    def change_password(self, token: str | None, current: str, new: str) -> None:
        """Cambia la contraseña y cierra las demás sesiones abiertas (otros dispositivos)."""
        session = self._users.get_session(hash_token(token or ""), self._clock())
        if session is None:
            raise UnauthorizedError()
        user = session.user
        if not verify_password(current, user.password_hash):
            raise InvalidDataError("La contraseña actual no es correcta.")
        if current == new:
            raise InvalidDataError("La nueva contraseña debe ser distinta de la actual.")
        user.password_hash = hash_password(new)
        self._users.delete_other_sessions(user.id, keep=session.token_hash)
