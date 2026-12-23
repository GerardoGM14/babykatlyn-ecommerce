import io

from PIL import Image


def png(width: int = 40, height: int = 30, color: str = "pink") -> bytes:
    out = io.BytesIO()
    Image.new("RGB", (width, height), color).save(out, "PNG")
    return out.getvalue()


def product_body(**overrides) -> dict:
    return {
        "name": "Vestido de prueba",
        "code": "tst001",
        "categorySlug": "bebe-0-3",
        "subcategory": "Vestidos de tul",
        "price": 59.9,
        "compareAt": None,
        "sizes": ["1 año", " 1 año ", "2 años", ""],
        "material": "  Tul ",
        "imageUrl": None,
        "exclusive": False,
        "status": "activo",
        **overrides,
    }
