from app.core.config import get_settings
from app.core.logging import configure_logging
from app.db.session import SessionLocal
from app.repositories.content_repository import ContentRepository
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.repositories.user_repository import UserRepository
from app.services.seed_service import SeedService


def main() -> None:
    settings = get_settings()
    configure_logging(settings.log_level)
    with SessionLocal() as db:
        SeedService(
            CategoryRepository(db), ProductRepository(db), UserRepository(db), ContentRepository(db)
        ).run(settings)


if __name__ == "__main__":
    main()
