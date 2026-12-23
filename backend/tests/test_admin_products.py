from fastapi.testclient import TestClient

BASE = "/api/v1/admin"


def first_ids(client: TestClient, n: int = 3) -> list[str]:
    items = client.get(f"{BASE}/productos", params={"por_pagina": n}).json()["items"]
    return [p["id"] for p in items]


def test_lists_the_catalog_paginated_in_camel_case(admin: TestClient):
    body = admin.get(f"{BASE}/productos").json()
    assert body["total"] == 460
    assert len(body["items"]) == 10
    product = body["items"][0]
    assert set(product) == {
        "id", "code", "name", "categorySlug", "categoryName", "subcategory", "imageUrl",
        "price", "compareAt", "sizes", "material", "exclusive", "status",
    }  # fmt: skip
    assert product["status"] == "activo"
    assert isinstance(product["price"], float)

    page2 = admin.get(f"{BASE}/productos", params={"pagina": 2}).json()["items"]
    assert page2[0]["id"] not in {p["id"] for p in body["items"]}


def test_search_ignores_accents_and_case_and_matches_code(admin: TestClient):
    by_name = admin.get(f"{BASE}/productos", params={"q": "CARDIGAN"}).json()
    assert by_name["total"] > 0
    by_code = admin.get(f"{BASE}/productos", params={"q": "vel003"}).json()
    assert by_code["items"][0]["code"] == "VEL003"
    # Los comodines de SQL se buscan como texto, no como patrón.
    assert admin.get(f"{BASE}/productos", params={"q": "%"}).json()["total"] == 0


def test_filters_by_category_and_without_photo(admin: TestClient):
    acc = admin.get(f"{BASE}/productos", params={"categoria": "accesorios", "por_pagina": 100})
    assert acc.json()["total"] == 140
    assert {p["categorySlug"] for p in acc.json()["items"]} == {"accesorios"}

    no_photo = admin.get(f"{BASE}/productos", params={"estado": "sin-foto", "por_pagina": 100})
    assert no_photo.json()["total"] > 0
    assert all(p["imageUrl"] is None for p in no_photo.json()["items"])


def test_invalid_filters_return_422(admin: TestClient):
    assert admin.get(f"{BASE}/productos", params={"estado": "raro"}).status_code == 422
    assert admin.get(f"{BASE}/productos", params={"por_pagina": 500}).status_code == 422


def test_hide_and_mark_exclusive(admin: TestClient):
    pid = first_ids(admin, 1)[0]
    response = admin.patch(f"{BASE}/productos/{pid}", json={"status": "oculto", "exclusive": True})
    assert response.json()["status"] == "oculto"
    assert response.json()["exclusive"] is True

    hidden = admin.get(f"{BASE}/productos", params={"estado": "ocultos"}).json()["items"]
    exclusives = admin.get(f"{BASE}/productos", params={"estado": "exclusivos"}).json()["items"]
    actives = admin.get(f"{BASE}/productos", params={"estado": "activos"}).json()
    assert [p["id"] for p in hidden] == [pid]
    assert [p["id"] for p in exclusives] == [pid]
    assert actives["total"] == 459


def test_sale_price_keeps_the_original_as_reference(admin: TestClient):
    pid = first_ids(admin, 1)[0]
    original = admin.get(f"{BASE}/productos", params={"por_pagina": 1}).json()["items"][0]["price"]
    url = f"{BASE}/productos/{pid}/rebaja"

    sale = admin.put(url, json={"salePrice": original - 5}).json()
    assert (sale["price"], sale["compareAt"]) == (original - 5, original)
    on_sale = admin.get(f"{BASE}/productos", params={"estado": "rebajados"}).json()["items"]
    assert [p["id"] for p in on_sale] == [pid]

    # Cambiar la rebaja mantiene el precio original como referencia
    assert admin.put(url, json={"salePrice": original - 8}).json()["compareAt"] == original
    # Redondea a céntimos
    assert admin.put(url, json={"salePrice": 10.005}).json()["price"] == 10.01

    restored = admin.put(url, json={"salePrice": None}).json()
    assert (restored["price"], restored["compareAt"]) == (original, None)


def test_sale_price_must_be_lower_than_original(admin: TestClient):
    pid = first_ids(admin, 1)[0]
    original = admin.get(f"{BASE}/productos", params={"por_pagina": 1}).json()["items"][0]["price"]
    for value in (original, original + 1, 0, -3):
        response = admin.put(f"{BASE}/productos/{pid}/rebaja", json={"salePrice": value})
        assert response.status_code == 422
        assert "menor que S/" in response.json()["error"]["message"]


def test_delete_and_restore_in_the_same_position(admin: TestClient):
    ids = first_ids(admin, 3)
    removed = admin.delete(f"{BASE}/productos/{ids[1]}")
    assert removed.json()["id"] == ids[1]
    assert first_ids(admin, 2) == [ids[0], ids[2]]
    assert admin.get(f"{BASE}/productos").json()["total"] == 459
    assert admin.patch(f"{BASE}/productos/{ids[1]}", json={"status": "oculto"}).status_code == 404

    assert admin.post(f"{BASE}/productos/{ids[1]}/restaurar").status_code == 200
    assert first_ids(admin, 3) == ids


def test_unknown_product_returns_404(admin: TestClient):
    response = admin.delete(f"{BASE}/productos/no-existe")
    assert response.status_code == 404
    assert response.json()["error"]["message"] == "El producto ya no existe."
    assert admin.post(f"{BASE}/productos/no-existe/restaurar").status_code == 404


def test_without_photo_summary_and_categories(admin: TestClient):
    summary = admin.get(f"{BASE}/productos/sin-foto", params={"limite": 3}).json()
    assert len(summary["items"]) == 3
    assert summary["total"] > 3

    categories = admin.get(f"{BASE}/categorias").json()
    assert (categories[0]["slug"], categories[0]["shortName"]) == ("bebe-0-3", "Bebé 0–3 años")
    assert categories[0]["productCount"] == 166
    assert [c["slug"] for c in categories][-1] == "juguetes"
