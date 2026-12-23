import re

from pydantic import Field, field_validator

from app.schemas.base import CamelModel, is_safe_link


def _link(v: str) -> str:
    v = v.strip()
    if not is_safe_link(v):
        raise ValueError("Usa una ruta de la tienda (/categoria/...) o una URL https.")
    return v


# ---- Banners ----
class BannerInput(CamelModel):
    tag: str = Field(min_length=1, max_length=60)
    title: str = Field(min_length=2, max_length=120)
    text: str = Field(default="", max_length=240)
    cta_label: str = Field(min_length=1, max_length=40)
    cta_href: str = Field(min_length=1, max_length=300)
    image_url: str = Field(min_length=1, max_length=300)
    image_alt: str = Field(default="", max_length=160)
    image_position: str = Field(default="center", max_length=40)
    active: bool = True

    @field_validator("cta_href", "image_url")
    @classmethod
    def _links(cls, v: str) -> str:
        return _link(v)

    @field_validator("image_position")
    @classmethod
    def _position(cls, v: str) -> str:
        v = " ".join(v.split()) or "center"
        if not re.fullmatch(r"[a-z0-9% ]+", v):
            raise ValueError("Encuadre no válido.")
        return v


class BannerOut(BannerInput):
    id: int


class StoreBannerCta(CamelModel):
    label: str
    href: str


class StoreBannerImage(CamelModel):
    url: str
    alt: str
    position: str


class StoreBanner(CamelModel):
    """Formato que usa el carrusel de la tienda (HeroSlide)."""

    id: str
    tag: str
    title: str
    text: str
    cta: StoreBannerCta
    image: StoreBannerImage


# ---- Configuración de la tienda ----
class Testimonial(CamelModel):
    """Opinión real de una clienta (la dueña la copia de WhatsApp o Instagram)."""

    name: str = Field(min_length=1, max_length=60)
    text: str = Field(min_length=5, max_length=300)
    rating: int = Field(default=5, ge=1, le=5)

    @field_validator("name", "text")
    @classmethod
    def _text(cls, v: str) -> str:
        return " ".join(v.split())


class FaqItem(CamelModel):
    question: str = Field(min_length=3, max_length=140)
    answer: str = Field(min_length=3, max_length=600)

    @field_validator("question", "answer")
    @classmethod
    def _text(cls, v: str) -> str:
        return v.strip()


class StoreSettingsData(CamelModel):
    """Todo lo público que la dueña puede cambiar sin tocar código."""

    # Código de país + número, sin + (51987654321). Vacío: se usa el número del build.
    whatsapp_number: str = Field(default="", max_length=15)
    instagram_url: str = Field(default="", max_length=200)
    tiktok_url: str = Field(default="", max_length=200)
    # Canal de difusión de WhatsApp (Comunidad VIP en la portada).
    whatsapp_channel_url: str = Field(default="", max_length=300)

    address: str = Field(default="[Dirección de la tienda]", max_length=200)
    schedule: str = Field(default="[Lun a Sáb, horario]", max_length=120)
    maps_url: str = Field(
        default="https://www.google.com/maps/search/?api=1&query=Baby+Katlyn", max_length=400
    )
    pickup_available: bool = False

    free_shipping_from: float = Field(default=200, ge=0, le=100_000)
    lima_delivery_fee: float = Field(default=10, ge=0, le=1_000)
    province_carriers: list[str] = Field(default_factory=lambda: ["Shalom", "Olva"], max_length=6)
    province_delivery_time: str = Field(default="3 días hábiles", max_length=60)

    payment_methods: str = Field(default="Yape o transferencia bancaria", max_length=120)
    # Número de Yape, cuentas bancarias, titular: se muestran en el checkout.
    payment_instructions: str = Field(default="", max_length=1000)

    # Portada: opiniones de clientas y preguntas frecuentes. Vacías no se muestran
    # (las preguntas, si están vacías, la tienda las arma con los datos de envío y pago).
    testimonials: list[Testimonial] = Field(default_factory=list, max_length=6)
    faqs: list[FaqItem] = Field(default_factory=list, max_length=8)

    @field_validator("whatsapp_number")
    @classmethod
    def _whatsapp(cls, v: str) -> str:
        digits = re.sub(r"\D", "", v)
        if digits and not 8 <= len(digits) <= 15:
            raise ValueError("Escribe el número con código de país, p. ej. 51987654321.")
        return digits

    @field_validator("instagram_url", "tiktok_url", "whatsapp_channel_url")
    @classmethod
    def _social(cls, v: str) -> str:
        v = v.strip()
        if v and not v.startswith("https://"):
            raise ValueError("Debe empezar con https://")
        return v

    @field_validator("maps_url")
    @classmethod
    def _maps(cls, v: str) -> str:
        v = v.strip()
        if not v.startswith("https://"):
            raise ValueError("Debe empezar con https://")
        return v

    @field_validator("province_carriers")
    @classmethod
    def _carriers(cls, v: list[str]) -> list[str]:
        return [c.strip() for c in v if c.strip()]
