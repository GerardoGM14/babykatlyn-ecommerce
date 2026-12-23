"""Importar y exportar el catálogo en Excel."""

import io

from fastapi.testclient import TestClient
from openpyxl import Workbook, load_workbook

ADMIN = "/api/v1/admin"
HEADER = [
    "Código", "Nombre", "Categoría", "Subcategoría", "Precio", "Precio antes",
    "Tallas", "Material", "Exclusivo", "Visible", "Foto", "ID (no editar)",
]  # fmt: skip


def xlsx(rows: list[list], header: list[str] = HEADER) -> bytes:
    wb = Workbook()
    sheet = wb.active
    sheet.append(header)
    for row in rows:
        sheet.append(row)
    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()


def upload(client: TestClient, content: bytes, apply: bool = False):
    return client.post(
        f"{ADMIN}/importar",
        params={"aplicar": apply},
        files={"archivo": ("productos.xlsx", content, "application/octet-stream")},
    )


ROWS = [
    # Actualiza VEL003 (existe) con precio y tallas nuevas.
    ["vel003", "Vestido ariana", "Bebé 0–3 años", "vestidos de tul", "S/ 75,50", None,
     "1 año; 2 años", "Tul", "sí", "", None],
    # Nuevo, sin código: se crea.
    [None, "Gorro de lana", "accesorios", "Sombreros y gorros", 25, 30, "", None, "", "no", None],
    # Errores
    ["X1", "Algo", "No existe", None, 10, None, None, None, None, None, None],
    ["X2", "Algo", "Niños", "Vestidos", 10, None, None, None, None, None, None],
    ["X3", "Algo", "Niños", None, "gratis", None, None, None, None, None, None],
    ["X4", "Algo", "Niños", None, 10, 5, None, None, None, None, None],
    ["X5", "", "Niños", None, 10, None, None, None, None, None, None],
    ["vel003", "Duplicado", "Niños", None, 10, None, None, None, None, None, None],
    [None, None, None, None, None, None, None, None, None, None, None],  # vacía: se ignora
]  # fmt: skip


def test_preview_does_not_save(admin: TestClient):
    result = upload(admin, xlsx(ROWS)).json()
    assert (result["applied"], result["created"], result["updated"], result["errors"]) == (
        False,
        1,
        1,
        6,
    )
    by_row = {r["row"]: r for r in result["rows"]}
    assert by_row[2]["action"] == "actualizar"
    assert by_row[3]["action"] == "crear"
    assert "Categoría «No existe» no existe" in by_row[4]["messages"][0]
    assert "Subcategoría «Vestidos» no existe" in by_row[5]["messages"][0]
    assert "no es un precio válido" in by_row[6]["messages"][0]
    assert "precio antes" in by_row[7]["messages"][0].lower()
    assert by_row[8]["messages"][0].startswith("Nombre:")
    assert "ya actualiza este producto" in by_row[9]["messages"][0]
    assert 10 not in by_row

    assert admin.get(f"{ADMIN}/productos/vel003").json()["price"] != 75.5
    assert admin.get(f"{ADMIN}/productos").json()["total"] == 460


def test_apply_creates_and_updates(admin: TestClient):
    result = upload(admin, xlsx(ROWS), apply=True).json()
    assert (result["applied"], result["created"], result["updated"]) == (True, 1, 1)

    vel = admin.get(f"{ADMIN}/productos/vel003").json()
    assert (vel["price"], vel["sizes"], vel["exclusive"], vel["subcategory"]) == (
        75.5,
        ["1 año", "2 años"],
        True,
        "Vestidos de tul",
    )
    gorro = admin.get(f"{ADMIN}/productos", params={"q": "gorro de lana"}).json()["items"][0]
    assert (gorro["status"], gorro["compareAt"]) == ("oculto", 30.0)

    # Reimportar el mismo archivo actualiza (no duplica) el producto sin código.
    again = upload(admin, xlsx(ROWS), apply=True).json()
    assert (again["created"], again["updated"]) == (0, 2)


def test_invalid_files(admin: TestClient):
    not_excel = upload(admin, b"hola")
    assert not_excel.status_code == 422
    assert "Usa la plantilla" in not_excel.json()["error"]["message"]
    no_header = upload(admin, xlsx([["a"]], header=["Columna rara"]))
    assert no_header.status_code == 422


def test_template_and_export(admin: TestClient):
    for path, rows in (("plantilla", 2), ("exportar", 461)):
        response = admin.get(f"{ADMIN}/importar/{path}")
        assert response.status_code == 200
        assert "spreadsheetml" in response.headers["content-type"]
        assert "attachment" in response.headers["content-disposition"]
        wb = load_workbook(io.BytesIO(response.content))
        assert wb.sheetnames == ["Productos", "Categorías"]
        sheet = wb["Productos"]
        assert [c.value for c in sheet[1]] == HEADER
        assert sheet.max_row == rows

    # Lo exportado se puede volver a importar sin errores.
    exported = admin.get(f"{ADMIN}/importar/exportar").content
    result = upload(admin, exported).json()
    assert (result["created"], result["errors"]) == (0, 0)
    assert result["updated"] == 460


def test_import_requires_session(client: TestClient):
    assert client.get(f"{ADMIN}/importar/plantilla").status_code == 401
