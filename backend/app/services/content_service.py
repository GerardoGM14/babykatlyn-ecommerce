"""Banners del carrusel y configuración de la tienda."""

from app.core.errors import InvalidDataError, NotFoundError
from app.models import Banner, StoreSettings
from app.repositories.content_repository import ContentRepository
from app.schemas.content import (
    BannerInput,
    BannerOut,
    StoreBanner,
    StoreBannerCta,
    StoreBannerImage,
    StoreSettingsData,
)

MAX_BANNERS = 12


def to_banner_out(b: Banner) -> BannerOut:
    return BannerOut(
        id=b.id,
        tag=b.tag,
        title=b.title,
        text=b.text,
        cta_label=b.cta_label,
        cta_href=b.cta_href,
        image_url=b.image_url,
        image_alt=b.image_alt,
        image_position=b.image_position,
        active=b.active,
    )


def to_store_banner(b: Banner) -> StoreBanner:
    return StoreBanner(
        id=str(b.id),
        tag=b.tag,
        title=b.title,
        text=b.text,
        cta=StoreBannerCta(label=b.cta_label, href=b.cta_href),
        image=StoreBannerImage(url=b.image_url, alt=b.image_alt, position=b.image_position),
    )


class BannerService:
    def __init__(self, content: ContentRepository) -> None:
        self._content = content

    def list_all(self) -> list[BannerOut]:
        return [to_banner_out(b) for b in self._content.banners()]

    def public(self) -> list[StoreBanner]:
        return [to_store_banner(b) for b in self._content.banners(only_active=True)]

    def _get(self, banner_id: int) -> Banner:
        banner = self._content.banner(banner_id)
        if banner is None:
            raise NotFoundError("El banner ya no existe.")
        return banner

    @staticmethod
    def _apply(banner: Banner, data: BannerInput) -> None:
        for field, value in data.model_dump().items():
            setattr(banner, field, value)

    def create(self, data: BannerInput) -> BannerOut:
        banners = self._content.banners()
        if len(banners) >= MAX_BANNERS:
            raise InvalidDataError(f"Puedes tener hasta {MAX_BANNERS} banners.")
        banner = Banner(position=max((b.position for b in banners), default=-1) + 1)
        self._apply(banner, data)
        self._content.add(banner)
        self._content.save()
        return to_banner_out(banner)

    def update(self, banner_id: int, data: BannerInput) -> BannerOut:
        banner = self._get(banner_id)
        self._apply(banner, data)
        self._content.save()
        return to_banner_out(banner)

    def delete(self, banner_id: int) -> None:
        self._content.delete(self._get(banner_id))
        self._content.save()

    def reorder(self, ids: list[str]) -> list[BannerOut]:
        banners = {str(b.id): b for b in self._content.banners()}
        if sorted(ids) != sorted(banners):
            raise InvalidDataError("El orden debe incluir todos los banners una sola vez.")
        for position, banner_id in enumerate(ids):
            banners[banner_id].position = position
        self._content.save()
        return self.list_all()


class SettingsService:
    def __init__(self, content: ContentRepository) -> None:
        self._content = content

    def get(self) -> StoreSettingsData:
        row = self._content.settings()
        # Los campos nuevos que aún no estén guardados toman su valor por defecto.
        return StoreSettingsData.model_validate(row.data if row else {})

    def update(self, data: StoreSettingsData) -> StoreSettingsData:
        row = self._content.settings()
        if row is None:
            row = StoreSettings(id=1)
            self._content.add(row)
        row.data = data.model_dump(mode="json")
        self._content.save()
        return data
