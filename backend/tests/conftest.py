"""Base de datos SQLite en memoria para las pruebas: el CI no necesita Postgres."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import Settings
from app.db.session import get_db
from app.main import create_app
from app.models import Base
from app.repositories.content_repository import ContentRepository
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.repositories.user_repository import UserRepository
from app.services.seed_service import SeedService

ADMIN_EMAIL = "duena@babykatlyn.pe"
ADMIN_PASSWORD = "clave-de-prueba-123"


def make_settings(**overrides) -> Settings:
    values = {
        "admin_email": ADMIN_EMAIL,
        "admin_password": ADMIN_PASSWORD,
        "admin_name": "Katlyn",
        **overrides,
    }
    return Settings(_env_file=None, **values)


@pytest.fixture
def db() -> Iterator[Session]:
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


def make_seed(db: Session) -> SeedService:
    return SeedService(
        CategoryRepository(db), ProductRepository(db), UserRepository(db), ContentRepository(db)
    )


@pytest.fixture
def seeded_db(db: Session) -> Session:
    """Categorías, los 460 productos del catálogo y la cuenta de administración."""
    make_seed(db).run(make_settings())
    return db


@pytest.fixture
def client(seeded_db: Session, tmp_path) -> TestClient:
    app = create_app(make_settings(media_dir=str(tmp_path / "media")))
    app.dependency_overrides[get_db] = lambda: seeded_db
    return TestClient(app, raise_server_exceptions=False)


@pytest.fixture
def admin(client: TestClient) -> TestClient:
    """Cliente con la sesión del panel ya iniciada."""
    response = client.post(
        "/api/v1/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    )
    assert response.status_code == 200
    return client
