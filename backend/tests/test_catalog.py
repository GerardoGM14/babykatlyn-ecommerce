from fastapi.testclient import TestClient

from app.core.text import slugify

STORE = "/api/v1/catalogo"
ADMIN = "/api/v1/admin"


def test_slugify_matches_the_frontend():
    assert slugify("Cárdigan y suéteres") == "cardigan-y-sueteres"
    assert slugify("  Niña 4–12 años ") == "nina-4-12-anos"


def test_catalog_is_public(client: TestClient):
    assert client.get(f"{STORE}/categorias").status_code == 200
    assert client.get(f"{STORE}/productos").status_code == 200


def test_categories_with_subcategory_counts_and_photo(client: TestClient):
    categories = client.get(f"{STORE}/categorias").json()
    assert [c["slug"] for c in categories] == [
        "bebe-0-3", "nina-4-12", "ninos", "accesorios", "juguetes",
    ]  # fmt: skip
    bebe = categories[0]
    assert set(bebe) == {
        "slug", "name", "shortName", "isClothing", "ageRange", "subcategories", "ageFilters",
    }  # fmt: skip
    assert bebe["ageRange"] == "0-3 años"
    assert sum(s["productCount"] for c in categories for s in c["subcategories"]) == 460
    juguetes = categories[-1]
    assert [s["productCount"] for s in juguetes["subcategories"]] == [0, 0]
    medias = next(s for s in categories[3]["subcategories"] if s["name"] == "Medias")
    assert medias["slug"] == "medias"
    assert medias["imageUrl"].startswith("/catalogo/")


def test_products_by_category_and_subcategory_slug(client: TestClient):
    page = client.get(
        f"{STORE}/productos", params={"categoria": "accesorios", "subcategoria": "medias"}
    )
    body = page.json()
    assert body["total"] > 0
    assert (body["page"], body["pageSize"]) == (1, 24)
    assert {p["subcategory"] for p in body["items"]} == {"Medias"}
    product = body["items"][0]
    assert product["isClothing"] is False
    assert product["inStock"] is True
    assert product["categoryName"] == "Accesorios"

    unknown = client.get(
        f"{STORE}/productos", params={"categoria": "accesorios", "subcategoria": "x"}
    )
    assert unknown.json()["total"] == 0


def test_photo_first_ordering(client: TestClient):
    items = client.get(
        f"{STORE}/productos", params={"por_pagina": 200, "foto_primero": True}
    ).json()["items"]
    with_photo = [p["imageUrl"] is not None for p in items]
    assert with_photo == sorted(with_photo, reverse=True)


def test_product_by_slug(client: TestClient):
    assert client.get(f"{STORE}/productos/vel003").json()["code"] == "VEL003"
    missing = client.get(f"{STORE}/productos/no-existe")
    assert missing.status_code == 404
    assert missing.json()["error"]["message"] == "Este producto ya no está disponible."


def test_admin_changes_show_up_in_the_store(admin: TestClient):
    slug = "vel003"
    price = admin.get(f"{STORE}/productos/{slug}").json()["price"]

    admin.put(f"{ADMIN}/productos/{slug}/rebaja", json={"salePrice": price - 10})
    admin.patch(f"{ADMIN}/productos/{slug}", json={"exclusive": True})
    on_store = admin.get(f"{STORE}/productos/{slug}").json()
    assert (on_store["price"], on_store["compareAt"], on_store["exclusive"]) == (
        price - 10,
        price,
        True,
    )

    admin.patch(f"{ADMIN}/productos/{slug}", json={"status": "oculto"})
    assert admin.get(f"{STORE}/productos/{slug}").status_code == 404
    total = sum(
        s["productCount"]
        for c in admin.get(f"{STORE}/categorias").json()
        for s in c["subcategories"]
    )
    assert total == 459

    admin.patch(f"{ADMIN}/productos/{slug}", json={"status": "activo"})
    admin.delete(f"{ADMIN}/productos/{slug}")
    assert admin.get(f"{STORE}/productos/{slug}").status_code == 404
    admin.post(f"{ADMIN}/productos/{slug}/restaurar")
    assert admin.get(f"{STORE}/productos/{slug}").status_code == 200
