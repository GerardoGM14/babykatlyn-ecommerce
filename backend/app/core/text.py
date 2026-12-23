import re
import unicodedata


def normalize(text: str) -> str:
    """Minúsculas y sin tildes, para buscar 'cardigan' y encontrar 'Cárdigan'."""
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower()


def slugify(text: str) -> str:
    """'Vestidos de tul' → 'vestidos-de-tul'. Igual que slugify() del frontend (@bk/seed)."""
    return re.sub(r"[^a-z0-9]+", "-", normalize(text)).strip("-")
