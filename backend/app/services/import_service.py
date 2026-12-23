"""Importar y exportar el catálogo en Excel.

Cada fila se empareja por ID (columna del Excel exportado), por código o por nombre dentro de su
categoría: si existe se actualiza, si no se crea. Primero se muestra una vista previa;
nada se guarda hasta confirmar.
"""

import io
import re
from dataclasses import dataclass, field
from typing import Any, Literal
from zipfile import BadZipFile

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils.exceptions import InvalidFileException
from pydantic import ValidationError

from app.core.errors import InvalidDataError
from app.core.text import normalize
from app.core.validation import spanish_message
from app.models import Category, Product
from app.repositories.product_repository import CategoryRepository, ProductRepository
from app.schemas.base import CamelModel
from app.schemas.product import ProductInput
from app.services.product_service import ProductEditor

MAX_BYTES = 5 * 1024 * 1024
MAX_ROWS = 3000

COLUMNS = [
    ("Código", "code"),
    ("Nombre", "name"),
    ("Categoría", "category"),
    ("Subcategoría", "subcategory"),
    ("Precio", "price"),
    ("Precio antes", "compare_at"),
    ("Tallas", "sizes"),
    ("Material", "material"),
    ("Exclusivo", "exclusive"),
    ("Visible", "visible"),
    ("Foto", "image_url"),
    # Identificador interno: lo trae el Excel exportado para actualizar sin ambigüedad.
    ("ID (no editar)", "slug"),
]
HEADERS = {normalize(title): key for title, key in COLUMNS}
LABELS = {key: title for title, key in COLUMNS} | {"category_slug": "Categoría"}

Action = Literal["crear", "actualizar", "error"]


class ImportRow(CamelModel):
    row: int
    action: Action
    name: str
    code: str | None
    messages: list[str]


class ImportResult(CamelModel):
    applied: bool
    created: int
    updated: int
    errors: int
    rows: list[ImportRow]


@dataclass
class _Plan:
    row: int
    data: ProductInput | None
    target: Product | None
    name: str
    code: str | None
    messages: list[str] = field(default_factory=list)

    @property
    def action(self) -> Action:
        if self.data is None:
            return "error"
        return "actualizar" if self.target else "crear"


def _yes(value: Any, default: bool) -> bool:
    if value is None or str(value).strip() == "":
        return default
    return normalize(str(value).strip()) in {"si", "sí", "s", "x", "1", "true", "verdadero"}


def _number(value: Any) -> float | None:
    if value is None or str(value).strip() == "":
        return None
    if isinstance(value, int | float):
        return float(value)
    text = str(value).replace("S/", "").replace(" ", "").replace(",", ".")
    try:
        return float(text)
    except ValueError as e:
        raise ValueError(f"«{value}» no es un precio válido") from e


def _text(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    text = " ".join(str(value).split())
    return text or None


class ImportService:
    def __init__(self, products: ProductRepository, categories: CategoryRepository) -> None:
        self._products = products
        self._categories = categories
        self._editor = ProductEditor(products, categories)

    # ---- Lectura ----
    @staticmethod
    def _read(content: bytes) -> list[tuple[int, dict[str, Any]]]:
        if len(content) > MAX_BYTES:
            raise InvalidDataError("El archivo pesa más de 5 MB.")
        try:
            sheet = load_workbook(io.BytesIO(content), read_only=True, data_only=True).worksheets[0]
        except (InvalidFileException, BadZipFile, KeyError, OSError, ValueError, IndexError) as e:
            raise InvalidDataError("No pudimos leer el archivo. Usa la plantilla en .xlsx.") from e

        rows = sheet.iter_rows(values_only=True)
        header = next(rows, None) or ()
        keys = [HEADERS.get(normalize(str(h or "").strip())) for h in header]
        if "name" not in keys or "category" not in keys or "price" not in keys:
            raise InvalidDataError(
                "La primera fila debe tener los títulos de la plantilla "
                "(Nombre, Categoría, Precio…)."
            )
        result = []
        for number, values in enumerate(rows, start=2):
            record = {k: v for k, v in zip(keys, values, strict=False) if k}
            if all(v is None or str(v).strip() == "" for v in record.values()):
                continue
            result.append((number, record))
            if len(result) > MAX_ROWS:
                raise InvalidDataError(f"El archivo tiene más de {MAX_ROWS} productos.")
        return result

    def _category(self, value: Any, categories: list[Category]) -> Category | None:
        wanted = normalize(_text(value) or "")
        for c in categories:
            if wanted in {normalize(c.slug), normalize(c.name), normalize(c.short_name)}:
                return c
        return None

    def _plan(self, content: bytes) -> list[_Plan]:
        categories = self._categories.all()
        products = self._products.all_visible()
        by_slug = {p.slug: p for p in products}
        by_code: dict[str, list[Product]] = {}
        for p in products:
            if p.code:
                by_code.setdefault(p.code.upper(), []).append(p)

        plans: list[_Plan] = []
        seen: set[tuple[str, str]] = set()
        targeted: set[int] = set()
        for number, r in self._read(content):
            name = _text(r.get("name")) or ""
            code = (_text(r.get("code")) or "").upper() or None
            plan = _Plan(row=number, data=None, target=None, name=name, code=code)
            plans.append(plan)

            category = self._category(r.get("category"), categories)
            if category is None:
                plan.messages.append(f"Categoría «{_text(r.get('category')) or ''}» no existe")
                continue
            subcategory = _text(r.get("subcategory"))
            if subcategory:
                match = next(
                    (s for s in category.subcategories if normalize(s) == normalize(subcategory)),
                    None,
                )
                if match is None:
                    plan.messages.append(
                        f"Subcategoría «{subcategory}» no existe en {category.name}"
                    )
                    continue
                subcategory = match
            key = (code or "", normalize(name))
            if code and key in seen:
                plan.messages.append(f"El código {code} está repetido en el archivo")
                continue

            try:
                sizes = [s for s in re.split(r"[;,|]", _text(r.get("sizes")) or "") if s.strip()]
                plan.data = ProductInput(
                    name=name,
                    code=code,
                    category_slug=category.slug,
                    subcategory=subcategory,
                    price=_number(r.get("price")),  # type: ignore[arg-type]
                    compare_at=_number(r.get("compare_at")),
                    sizes=sizes,
                    material=_text(r.get("material")),
                    image_url=_text(r.get("image_url")),
                    exclusive=_yes(r.get("exclusive"), False),
                    status="activo" if _yes(r.get("visible"), True) else "oculto",
                )
            except ValueError as e:
                messages = (
                    [
                        f"{LABELS.get(str(err['loc'][0]), err['loc'][0])}: {spanish_message(err)}"
                        for err in e.errors()
                    ]
                    if isinstance(e, ValidationError)
                    else [str(e)]
                )
                plan.messages.extend(messages)
                continue
            if plan.data.compare_at is not None and plan.data.compare_at <= plan.data.price:
                plan.messages.append("El precio antes debe ser mayor que el precio")
                plan.data = None
                continue

            slug = _text(r.get("slug"))
            if slug and slug in by_slug:
                plan.target = by_slug[slug]
            elif code:
                seen.add(key)
                matches = by_code.get(code, [])
                if len(matches) > 1:
                    # Código compartido (pasa en el catálogo de Canva): se desempata por nombre.
                    matches = [
                        p for p in matches if normalize(p.name) == normalize(name)
                    ] or matches
                if len(matches) > 1:
                    plan.messages.append(f"Hay {len(matches)} productos con el código {code}")
                    plan.data = None
                    continue
                plan.target = matches[0] if matches else None
            else:
                plan.target = next(
                    (
                        p
                        for p in products
                        if p.category_id == category.id and normalize(p.name) == normalize(name)
                    ),
                    None,
                )
            if plan.target is not None:
                if plan.target.id in targeted:
                    plan.messages.append("Otra fila del archivo ya actualiza este producto")
                    plan.data, plan.target = None, None
                    continue
                targeted.add(plan.target.id)
        return plans

    def run(self, content: bytes, apply: bool) -> ImportResult:
        plans = self._plan(content)
        created = updated = 0
        if apply:
            for plan in plans:
                if plan.data is None:
                    continue
                if plan.target:
                    self._editor.update(plan.target.slug, plan.data)
                    updated += 1
                else:
                    self._editor.create(plan.data)
                    created += 1
        else:
            created = sum(p.action == "crear" for p in plans)
            updated = sum(p.action == "actualizar" for p in plans)
        return ImportResult(
            applied=apply,
            created=created,
            updated=updated,
            errors=sum(p.action == "error" for p in plans),
            rows=[
                ImportRow(row=p.row, action=p.action, name=p.name, code=p.code, messages=p.messages)
                for p in plans
            ],
        )

    # ---- Escritura ----
    def _workbook(self, products: list[Product]) -> bytes:
        wb = Workbook()
        sheet = wb.active
        sheet.title = "Productos"
        sheet.append([title for title, _ in COLUMNS])
        for cell in sheet[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill("solid", fgColor="A85A6A")
        for p in products:
            sheet.append(
                [
                    p.code,
                    p.name,
                    p.category.short_name,
                    p.subcategory,
                    float(p.price),
                    float(p.compare_at) if p.compare_at is not None else None,
                    ", ".join(p.sizes),
                    p.material,
                    "Sí" if p.exclusive else "No",
                    "Sí" if p.status == "activo" else "No",
                    p.image_url,
                    p.slug if p.id else None,
                ]
            )
        widths = (12, 36, 16, 22, 10, 12, 30, 16, 10, 9, 40, 30)
        for column, width in zip("ABCDEFGHIJKL", widths, strict=True):
            sheet.column_dimensions[column].width = width
        sheet.freeze_panes = "A2"

        guide = wb.create_sheet("Categorías")
        guide.append(["Categoría", "Subcategorías válidas"])
        for cell in guide[1]:
            cell.font = Font(bold=True)
        for c in self._categories.all():
            guide.append([c.short_name, ", ".join(c.subcategories)])
        guide.column_dimensions["A"].width = 18
        guide.column_dimensions["B"].width = 120

        out = io.BytesIO()
        wb.save(out)
        return out.getvalue()

    def export(self) -> bytes:
        return self._workbook(self._products.all_visible())

    def template(self) -> bytes:
        example = Product(
            code="VES001",
            name="Vestido de tul rosado",
            category=Category(short_name="Bebé 0–3 años"),
            subcategory="Vestidos de tul",
            price=59.9,
            compare_at=None,
            sizes=["6 - 9 meses", "1 año", "2 años"],
            material="Tul y algodón",
            exclusive=False,
            status="activo",
            image_url=None,
        )
        return self._workbook([example])
