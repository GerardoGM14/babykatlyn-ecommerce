"""Edades de las tallas ("6 - 9 meses", "3 - 4 años") como rangos de meses, para filtrar.

- Meses: "6 - 9 meses" cubre [6, 9). "3 meses" cubre [3, 4).
- Años: incluyen la edad final, "3 - 4 años" cubre las edades 3 y 4 → [36, 60). "5 años" → [60, 72).
Lo que no es una edad (AGOTADO, "21 (12.3cm)") no se filtra.
"""

import re
from dataclasses import dataclass

from app.core.text import normalize, slugify

# Se aplica sobre el texto sin espacios ni tildes ("6-9meses", "3anos"): sin \s* no hay
# retrocesos costosos con textos raros.
_PATTERN = re.compile(r"^(\d{1,3})(?:[-a–](\d{1,3}))?(mes|meses|ano|anos)$")

AgeRange = tuple[int, int]


def parse_age(label: str) -> AgeRange | None:
    match = _PATTERN.match("".join(normalize(label).split()))
    if not match:
        return None
    start, end, unit = int(match[1]), int(match[2] or match[1]), match[3]
    if end < start:
        return None
    if unit.startswith("mes"):
        return (start, end if end > start else start + 1)
    return (start * 12, end * 12 + 12)


def overlaps(a: AgeRange, b: AgeRange) -> bool:
    return a[0] < b[1] and b[0] < a[1]


@dataclass(frozen=True)
class AgeFilter:
    slug: str
    label: str
    range: AgeRange


# Lo que pidió la dueña para bebé (0–3 años).
BABY_LABELS = [
    "0 - 3 meses",
    "3 - 6 meses",
    "6 - 9 meses",
    "9 - 12 meses",
    "12 - 18 meses",
    "18 - 24 meses",
    "2 - 3 años",
]


def _filter(label: str) -> AgeFilter:
    age = parse_age(label)
    assert age is not None, label
    return AgeFilter(slug=slugify(label), label=label, range=age)


def filters_for(age_range: str | None) -> list[AgeFilter]:
    """Filtros de edad de una categoría según su rango ("0-3 años" → meses; "4-12 años" → años)."""
    if not age_range:
        return []
    parsed = parse_age(age_range)
    if parsed is None:
        return []
    first_year, last_year = parsed[0] // 12, parsed[1] // 12 - 1
    if last_year <= 3:
        return [_filter(label) for label in BABY_LABELS]
    return [_filter(f"{year} años") for year in range(first_year, last_year + 1)]


def matches(sizes: list[str], age: AgeRange) -> bool:
    return any((r := parse_age(s)) is not None and overlaps(r, age) for s in sizes)
