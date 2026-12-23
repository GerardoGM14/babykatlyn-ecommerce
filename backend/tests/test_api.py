import re

from fastapi import APIRouter
from fastapi.testclient import TestClient

from app.api.deps import get_health_repository
from app.core.config import Settings
from app.core.errors import ForbiddenError
from app.main import create_app

REFERENCE = re.compile(r"^KTL-\d{3}-[0-9A-F]{4}$")


class FakeProbe:
    def __init__(self, up: bool) -> None:
        self.up = up

    def database_is_up(self) -> bool:
        return self.up


def make_client(db_up: bool = True, **overrides) -> TestClient:
    app = create_app(Settings(**overrides))
    app.dependency_overrides[get_health_repository] = lambda: FakeProbe(db_up)

    extra = APIRouter()

    @extra.get("/boom")
    def boom() -> None:
        raise RuntimeError("fallo de prueba")

    @extra.get("/private")
    def private() -> None:
        raise ForbiddenError()

    app.include_router(extra, prefix="/api/v1/test")
    return TestClient(app, raise_server_exceptions=False)


def test_health_ok():
    response = make_client().get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["database"] == "up"


def test_health_degraded_when_database_down():
    body = make_client(db_up=False).get("/api/v1/health").json()
    assert body["status"] == "degraded"
    assert body["database"] == "down"


def test_unknown_route_returns_404_error_format():
    response = make_client().get("/api/v1/no-existe")
    body = response.json()["error"]
    assert response.status_code == 404
    assert body["code"] == "not_found"
    assert REFERENCE.match(body["reference"])
    assert response.headers["X-Error-Reference"] == body["reference"]


def test_domain_error_is_translated():
    response = make_client().get("/api/v1/test/private")
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_unhandled_error_returns_500_without_leaking_details():
    response = make_client().get("/api/v1/test/boom")
    body = response.json()["error"]
    assert response.status_code == 500
    assert "fallo de prueba" not in body["message"]


def test_maintenance_mode_returns_503_but_keeps_health():
    client = make_client(maintenance_mode=True)
    assert client.get("/api/v1/health").status_code == 200
    response = client.get("/api/v1/test/private")
    assert response.status_code == 503
    assert response.headers["Retry-After"] == "600"


def test_maintenance_mode_keeps_public_settings(client):
    from app.db.session import get_db
    from app.main import create_app
    from tests.conftest import make_settings

    db = client.app.dependency_overrides[get_db]
    app = create_app(make_settings(maintenance_mode=True))
    app.dependency_overrides[get_db] = db
    maintenance = TestClient(app)
    assert maintenance.get("/api/v1/catalogo/configuracion").status_code == 200
    assert maintenance.get("/api/v1/catalogo/categorias").status_code == 503
