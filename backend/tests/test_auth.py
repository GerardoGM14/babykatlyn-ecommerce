from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.errors import UnauthorizedError
from app.core.security import hash_password, verify_password
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from tests.conftest import ADMIN_EMAIL, ADMIN_PASSWORD

LOGIN = "/api/v1/auth/login"
ME = "/api/v1/auth/me"


def test_password_hash_roundtrip():
    stored = hash_password("una clave")
    assert stored.startswith("scrypt$")
    assert verify_password("una clave", stored)
    assert not verify_password("otra clave", stored)
    assert not verify_password("una clave", "formato-invalido")
    assert not verify_password("una clave", stored.replace("scrypt", "md5", 1))


def test_login_sets_httponly_cookie_and_me_returns_user(client: TestClient):
    response = client.post(LOGIN, json={"email": ADMIN_EMAIL.upper(), "password": ADMIN_PASSWORD})
    assert response.status_code == 200
    assert response.json() == {"id": "1", "name": "Katlyn", "email": ADMIN_EMAIL, "role": "admin"}

    cookie = response.headers["set-cookie"]
    assert "bk_admin_session=" in cookie
    assert "HttpOnly" in cookie
    assert "Path=/api/v1" in cookie
    assert "samesite=lax" in cookie.lower()
    assert "Secure" not in cookie  # en desarrollo; en producción sí

    assert client.get(ME).json()["email"] == ADMIN_EMAIL


def test_login_with_wrong_credentials_returns_401(client: TestClient):
    for body in (
        {"email": ADMIN_EMAIL, "password": "mala"},
        {"email": "otra@correo.pe", "password": ADMIN_PASSWORD},
    ):
        response = client.post(LOGIN, json=body)
        assert response.status_code == 401
        assert response.json()["error"]["message"] == "Correo o contraseña incorrectos."
        assert "set-cookie" not in response.headers


def test_me_without_session_returns_401(client: TestClient):
    assert client.get(ME).status_code == 401
    client.cookies.set("bk_admin_session", "token-inventado", path="/api/v1")
    assert client.get(ME).status_code == 401


def test_logout_closes_the_session(admin: TestClient):
    token = admin.cookies.get("bk_admin_session")
    assert admin.post("/api/v1/auth/logout").status_code == 204
    # Aunque alguien guardara el token, ya no sirve.
    admin.cookies.set("bk_admin_session", token, path="/api/v1")
    assert admin.get(ME).status_code == 401


def test_session_expires(seeded_db: Session):
    now = datetime(2026, 12, 1, tzinfo=UTC)
    clock = {"now": now}
    service = AuthService(UserRepository(seeded_db), session_days=7, clock=lambda: clock["now"])
    _, token = service.login(ADMIN_EMAIL, ADMIN_PASSWORD)

    clock["now"] = now + timedelta(days=6)
    assert service.current_user(token).email == ADMIN_EMAIL

    clock["now"] = now + timedelta(days=8)
    with pytest.raises(UnauthorizedError):
        service.current_user(token)


def test_inactive_user_cannot_log_in(seeded_db: Session):
    user = UserRepository(seeded_db).get_by_email(ADMIN_EMAIL)
    user.is_active = False
    seeded_db.commit()
    service = AuthService(UserRepository(seeded_db), session_days=7)
    with pytest.raises(UnauthorizedError):
        service.login(ADMIN_EMAIL, ADMIN_PASSWORD)


def test_admin_routes_require_session(client: TestClient):
    response = client.get("/api/v1/admin/productos")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"
