"""Fotos subidas desde el admin y vouchers: se validan, se giran según EXIF, se achican y se
guardan en WebP con un nombre aleatorio (nunca el nombre que manda el navegador)."""

import io
import uuid
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.errors import InvalidDataError, NotFoundError

MAX_BYTES = 10 * 1024 * 1024
# Más píxeles que esto no es una foto de celular: protege contra imágenes "bomba".
Image.MAX_IMAGE_PIXELS = 50_000_000

PUBLIC_FOLDERS = {"productos", "banners"}


class MediaStorage:
    def __init__(self, media_dir: str, media_url: str) -> None:
        self._root = Path(media_dir)
        self._url = media_url.rstrip("/")

    @property
    def public_root(self) -> Path:
        return self._root / "public"

    def _save(self, data: bytes, target: Path, max_side: int) -> None:
        if not data:
            raise InvalidDataError("El archivo está vacío.")
        if len(data) > MAX_BYTES:
            raise InvalidDataError("La imagen pesa más de 10 MB.")
        try:
            with Image.open(io.BytesIO(data)) as probe:
                probe.verify()
            with Image.open(io.BytesIO(data)) as original:
                image = ImageOps.exif_transpose(original)
                image.thumbnail((max_side, max_side))
                if image.mode not in ("RGB", "RGBA"):
                    image = image.convert("RGBA" if "transparency" in image.info else "RGB")
                target.parent.mkdir(parents=True, exist_ok=True)
                image.save(target, "WEBP", quality=82, method=4)
        except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError) as e:
            raise InvalidDataError(
                "El archivo no es una imagen válida (usa JPG, PNG o WebP)."
            ) from e

    def save_public(self, data: bytes, folder: str) -> str:
        """Guarda una foto pública y devuelve su URL (/api/v1/media/productos/abc.webp)."""
        if folder not in PUBLIC_FOLDERS:
            raise InvalidDataError("Carpeta no permitida.")
        name = f"{folder}/{uuid.uuid4().hex}.webp"
        self._save(data, self.public_root / name, max_side=1600)
        return f"{self._url}/{name}"

    def save_voucher(self, data: bytes) -> str:
        """Guarda el voucher en la carpeta privada y devuelve su ruta relativa."""
        name = f"vouchers/{uuid.uuid4().hex}.webp"
        self._save(data, self._root / "private" / name, max_side=2000)
        return name

    def private_file(self, relative: str) -> Path:
        path = (self._root / "private" / relative).resolve()
        private = (self._root / "private").resolve()
        if private not in path.parents or not path.is_file():
            raise NotFoundError("El archivo no existe.")
        return path
