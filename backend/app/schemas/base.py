from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """El frontend trabaja en camelCase (imageUrl, compareAt); Python en snake_case."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


def is_safe_link(value: str) -> bool:
    """Ruta del propio sitio (/categoria/...) o URL https. Rechaza //otro-sitio y javascript:."""
    if value.startswith("https://"):
        return True
    # "/\otro-sitio" los navegadores lo tratan igual que "//otro-sitio".
    return value.startswith("/") and value[1:2] not in ("/", "\\")
