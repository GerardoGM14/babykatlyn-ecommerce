from sqlalchemy.orm import Session

from app.core.security import verify_password
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.repositories.user_repository import UserRepository
from tests.conftest import ADMIN_EMAIL, ADMIN_PASSWORD, make_seed, make_settings


def test_loads_categories_catalog_and_admin(seeded_db: Session):
    assert [c.slug for c in CategoryRepository(seeded_db).all()] == [
        "bebe-0-3", "nina-4-12", "ninos", "accesorios", "juguetes",
    ]  # fmt: skip
    assert ProductRepository(seeded_db).count() == 460

    admin = UserRepository(seeded_db).get_by_email(ADMIN_EMAIL)
    assert admin is not None
    assert admin.role == "admin"
    assert verify_password(ADMIN_PASSWORD, admin.password_hash)


def test_running_twice_does_not_duplicate_anything(seeded_db: Session):
    make_seed(seeded_db).run(make_settings(admin_email="otra@correo.pe"))
    assert len(CategoryRepository(seeded_db).all()) == 5
    assert ProductRepository(seeded_db).count() == 460
    assert UserRepository(seeded_db).count() == 1
    assert UserRepository(seeded_db).get_by_email("otra@correo.pe") is None


def test_without_admin_credentials_no_user_is_created(db: Session):
    make_seed(db).run(make_settings(admin_email=None, admin_password=None))
    assert UserRepository(db).count() == 0
    assert ProductRepository(db).count() == 460


def test_skips_products_with_unknown_category(db: Session):
    seed = make_seed(db)
    seed.seed_categories([])
    loaded = seed.seed_products(
        [
            {
                "slug": "x", "code": None, "name": "X", "category": "no-existe",
                "subcategory": None, "price": 10, "sizes": [], "material": None,
                "image": None, "exclusive": False,
            }
        ]
    )  # fmt: skip
    assert loaded == 0
