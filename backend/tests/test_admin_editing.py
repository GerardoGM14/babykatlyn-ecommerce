"""Formulario de productos, fotos, categorías, banners, configuración y contraseña."""

from fastapi.testclient import TestClient

from app.schemas.base import is_safe_link
from tests.conftest import ADMIN_PASSWORD
from tests.helpers import png, product_body

ADMIN = "/api/v1/admin"
STORE = "/api/v1/catalogo"


# ---- Productos ----
def test_create_product_appears_first_and_in_the_store(admin: TestClient):
    created = admin.post(f"{ADMIN}/productos", json=product_body())
    assert created.status_code == 201
    body = created.json()
    assert body["id"] == "vestido-de-prueba-tst001"
    assert (body["code"], body["material"], body["sizes"]) == ("TST001", "Tul", ["1 año", "2 años"])

    first = admin.get(f"{ADMIN}/productos", params={"por_pagina": 1}).json()["items"][0]
    assert first["id"] == body["id"]
    assert admin.get(f"{STORE}/productos/{body['id']}").json()["price"] == 59.9
    found = admin.get(f"{ADMIN}/productos", params={"q": "vestido de prueba"}).json()
    assert found["total"] == 1

    again = admin.post(f"{ADMIN}/productos", json=product_body()).json()
    assert again["id"] == "vestido-de-prueba-tst001-2"


def test_edit_product(admin: TestClient):
    url = f"{ADMIN}/productos/vel003"
    current = admin.get(url).json()
    edited = admin.put(
        url,
        json=product_body(
            name=current["name"],
            code=current["code"],
            categorySlug="nina-4-12",
            subcategory="Pijamas",
            price=70,
            compareAt=90,
            status="oculto",
        ),
    ).json()
    assert (edited["categorySlug"], edited["subcategory"]) == ("nina-4-12", "Pijamas")
    assert (edited["price"], edited["compareAt"], edited["status"]) == (70.0, 90.0, "oculto")
    assert admin.get(f"{STORE}/productos/vel003").status_code == 404


def test_product_validation_messages_in_spanish(admin: TestClient):
    bad_sub = admin.post(f"{ADMIN}/productos", json=product_body(subcategory="Juguetes"))
    assert bad_sub.status_code == 422
    assert "no es una subcategoría" in bad_sub.json()["error"]["message"]

    bad_cat = admin.post(f"{ADMIN}/productos", json=product_body(categorySlug="x"))
    assert bad_cat.json()["error"]["message"] == "Elige una categoría válida."

    bad_compare = admin.post(f"{ADMIN}/productos", json=product_body(compareAt=10))
    assert "precio anterior" in bad_compare.json()["error"]["message"]

    fields = admin.post(
        f"{ADMIN}/productos", json=product_body(name="", price=0, imageUrl="//evil.example/x.png")
    ).json()["error"]["fields"]
    assert fields["name"] == "Debe tener al menos 2 caracteres."
    assert fields["price"] == "Debe ser mayor que 0."
    assert "ruta del sitio" in fields["imageUrl"]

    assert admin.get(f"{ADMIN}/productos/no-existe").status_code == 404
    assert admin.put(f"{ADMIN}/productos/no-existe", json=product_body()).status_code == 404


def test_safe_links():
    assert is_safe_link("/categoria/bebe-0-3")
    assert is_safe_link("https://wa.me/51")
    for bad in ("//evil.com", "/\\evil.com", "javascript:alert(1)", "http://x.com"):
        assert not is_safe_link(bad)


# ---- Fotos ----
def test_upload_photo_is_converted_to_webp_and_served(admin: TestClient):
    response = admin.post(
        f"{ADMIN}/media",
        params={"carpeta": "banners"},
        files={"archivo": ("foto.png", png(3000, 1500), "image/png")},
    )
    assert response.status_code == 201
    url = response.json()["url"]
    assert url.startswith("/api/v1/media/banners/") and url.endswith(".webp")

    served = admin.get(url)
    assert served.status_code == 200
    assert served.content[:4] == b"RIFF"  # WebP


def test_upload_rejects_non_images(admin: TestClient):
    for data in (b"", b"no soy una imagen"):
        response = admin.post(f"{ADMIN}/media", files={"archivo": ("x.png", data, "image/png")})
        assert response.status_code == 422
    assert (
        admin.post(
            f"{ADMIN}/media", params={"carpeta": "vouchers"}, files={"archivo": ("x.png", png())}
        ).status_code
        == 422
    )


def test_media_requires_session(client: TestClient):
    response = client.post(f"{ADMIN}/media", files={"archivo": ("x.png", png(), "image/png")})
    assert response.status_code == 401


# ---- Categorías ----
def category_body(**overrides) -> dict:
    return {
        "name": "Ropa de cama",
        "shortName": "Cama",
        "ageRange": "",
        "isClothing": False,
        "subcategories": [{"name": "Sábanas"}, {"name": "Mantas"}],
        **overrides,
    }


def test_create_reorder_and_delete_category(admin: TestClient):
    created = admin.post(f"{ADMIN}/categorias", json=category_body()).json()
    assert created["slug"] == "ropa-de-cama"
    assert created["ageRange"] is None
    assert [s["name"] for s in created["subcategories"]] == ["Sábanas", "Mantas"]

    slugs = [c["slug"] for c in admin.get(f"{ADMIN}/categorias").json()]
    assert slugs[-1] == "ropa-de-cama"
    new_order = ["ropa-de-cama", *slugs[:-1]]
    reordered = admin.put(f"{ADMIN}/categorias/orden", json={"ids": new_order}).json()
    assert [c["slug"] for c in reordered] == new_order
    assert admin.get(f"{STORE}/categorias").json()[0]["slug"] == "ropa-de-cama"
    assert admin.put(f"{ADMIN}/categorias/orden", json={"ids": slugs[:2]}).status_code == 422

    assert admin.delete(f"{ADMIN}/categorias/ropa-de-cama").status_code == 204
    in_use = admin.delete(f"{ADMIN}/categorias/accesorios")
    assert in_use.status_code == 422
    assert admin.delete(f"{ADMIN}/categorias/no-existe").status_code == 404


def test_rename_subcategory_moves_its_products(admin: TestClient):
    acc = next(c for c in admin.get(f"{ADMIN}/categorias").json() if c["slug"] == "accesorios")
    medias = next(s for s in acc["subcategories"] if s["name"] == "Medias")
    subs = [
        {"name": "Calcetines" if s["name"] == "Medias" else s["name"], "previousName": s["name"]}
        for s in acc["subcategories"]
    ]
    body = {**category_body(name=acc["name"], shortName=acc["shortName"]), "subcategories": subs}
    updated = admin.put(f"{ADMIN}/categorias/accesorios", json=body).json()
    calcetines = next(s for s in updated["subcategories"] if s["name"] == "Calcetines")
    assert calcetines["productCount"] == medias["productCount"]

    page = admin.get(
        f"{STORE}/productos", params={"categoria": "accesorios", "subcategoria": "calcetines"}
    ).json()
    assert page["total"] == medias["productCount"]
    assert admin.get(f"{ADMIN}/productos", params={"q": "calcetines"}).json()["total"] > 0


def test_cannot_remove_subcategory_with_products_or_repeat_names(admin: TestClient):
    acc = next(c for c in admin.get(f"{ADMIN}/categorias").json() if c["slug"] == "accesorios")
    keep = [{"name": s["name"]} for s in acc["subcategories"] if s["name"] != "Medias"]
    body = category_body(name=acc["name"], shortName=acc["shortName"], subcategories=keep)
    response = admin.put(f"{ADMIN}/categorias/accesorios", json=body)
    assert response.status_code == 422
    assert "No puedes quitar «Medias»" in response.json()["error"]["message"]

    repeated = category_body(subcategories=[{"name": "Gorros"}, {"name": "gorros"}])
    assert admin.post(f"{ADMIN}/categorias", json=repeated).status_code == 422


# ---- Banners ----
def banner_body(**overrides) -> dict:
    return {
        "tag": "Navidad",
        "title": "Looks navideños",
        "text": "Para la foto familiar.",
        "ctaLabel": "Ver navideños",
        "ctaHref": "/categoria/bebe-0-3/navidenos",
        "imageUrl": "/demo/hero-fiesta.jpg",
        "imageAlt": "Niña con vestido rojo",
        "imagePosition": "center 30%",
        "active": True,
        **overrides,
    }


def test_banners_crud_and_store(admin: TestClient):
    initial = admin.get(f"{ADMIN}/banners").json()
    assert len(initial) == 3
    assert len(admin.get(f"{STORE}/banners").json()) == 3

    created = admin.post(f"{ADMIN}/banners", json=banner_body()).json()
    store = admin.get(f"{STORE}/banners").json()
    assert store[-1]["cta"] == {"label": "Ver navideños", "href": "/categoria/bebe-0-3/navidenos"}
    assert store[-1]["image"]["position"] == "center 30%"

    hidden = admin.put(f"{ADMIN}/banners/{created['id']}", json=banner_body(active=False)).json()
    assert hidden["active"] is False
    assert len(admin.get(f"{STORE}/banners").json()) == 3

    ids = [str(b["id"]) for b in admin.get(f"{ADMIN}/banners").json()]
    reordered = admin.put(f"{ADMIN}/banners/orden", json={"ids": ids[::-1]}).json()
    assert [str(b["id"]) for b in reordered] == ids[::-1]
    assert admin.put(f"{ADMIN}/banners/orden", json={"ids": ids[:1]}).status_code == 422

    assert admin.delete(f"{ADMIN}/banners/{created['id']}").status_code == 204
    assert admin.delete(f"{ADMIN}/banners/{created['id']}").status_code == 404
    bad = admin.post(f"{ADMIN}/banners", json=banner_body(ctaHref="javascript:alert(1)"))
    assert bad.status_code == 422


def test_banner_limit(admin: TestClient):
    for _ in range(9):
        assert admin.post(f"{ADMIN}/banners", json=banner_body()).status_code == 201
    response = admin.post(f"{ADMIN}/banners", json=banner_body())
    assert response.status_code == 422


# ---- Configuración ----
def test_store_settings(admin: TestClient):
    defaults = admin.get(f"{STORE}/configuracion").json()
    assert defaults["freeShippingFrom"] == 200
    assert defaults["provinceCarriers"] == ["Shalom", "Olva"]

    body = {
        **defaults,
        "whatsappNumber": "+51 987 654 321",
        "limaDeliveryFee": 12,
        "provinceCarriers": ["Shalom", " ", "Olva", "Marvisur"],
        "paymentInstructions": "Yape: 987654321",
        "pickupAvailable": True,
    }
    saved = admin.put(f"{ADMIN}/configuracion", json=body).json()
    assert saved["whatsappNumber"] == "51987654321"
    assert saved["provinceCarriers"] == ["Shalom", "Olva", "Marvisur"]
    assert admin.get(f"{STORE}/configuracion").json()["limaDeliveryFee"] == 12

    bad = admin.put(f"{ADMIN}/configuracion", json={**body, "whatsappNumber": "123"})
    assert bad.status_code == 422
    assert (
        admin.put(f"{ADMIN}/configuracion", json={**body, "instagramUrl": "http://x"}).status_code
        == 422
    )


def test_home_content_settings(admin: TestClient):
    base = admin.get(f"{STORE}/configuracion").json()
    assert (base["testimonials"], base["faqs"], base["whatsappChannelUrl"]) == ([], [], "")

    body = {
        **base,
        "whatsappChannelUrl": "https://whatsapp.com/channel/abc",
        "testimonials": [{"name": " Ana  M. ", "text": "Llegó súper bien empacado.", "rating": 5}],
        "faqs": [{"question": "¿Hacen cambios?", "answer": "Sí, dentro de 7 días."}],
    }
    saved = admin.put(f"{ADMIN}/configuracion", json=body).json()
    assert saved["testimonials"][0]["name"] == "Ana M."
    assert admin.get(f"{STORE}/configuracion").json()["faqs"][0]["question"] == "¿Hacen cambios?"

    bad = [
        {**body, "testimonials": [{"name": "A", "text": "Muy bueno", "rating": 6}]},
        {**body, "testimonials": [{"name": "A", "text": "x"}]},
        {**body, "faqs": [{"question": "?", "answer": "a"}]},
        {**body, "whatsappChannelUrl": "http://x"},
        {**body, "testimonials": [{"name": "A", "text": "Muy bueno"}] * 7},
    ]
    for case in bad:
        assert admin.put(f"{ADMIN}/configuracion", json=case).status_code == 422


def test_settings_are_admin_only(client: TestClient):
    assert client.put(f"{ADMIN}/configuracion", json={}).status_code == 401


# ---- Contraseña ----
def test_change_password(admin: TestClient):
    url = "/api/v1/auth/password"
    wrong = admin.put(url, json={"currentPassword": "mala", "newPassword": "otra-clave-larga"})
    assert wrong.status_code == 422
    same = admin.put(url, json={"currentPassword": ADMIN_PASSWORD, "newPassword": ADMIN_PASSWORD})
    assert same.status_code == 422
    short = admin.put(url, json={"currentPassword": ADMIN_PASSWORD, "newPassword": "corta"})
    assert short.status_code == 422

    ok = admin.put(url, json={"currentPassword": ADMIN_PASSWORD, "newPassword": "nueva-clave-123"})
    assert ok.status_code == 204
    assert admin.get("/api/v1/auth/me").status_code == 200  # la sesión actual sigue abierta

    login = {"email": "duena@babykatlyn.pe"}
    assert (
        admin.post("/api/v1/auth/login", json={**login, "password": ADMIN_PASSWORD}).status_code
        == 401
    )
    assert (
        admin.post("/api/v1/auth/login", json={**login, "password": "nueva-clave-123"}).status_code
        == 200
    )


def test_change_password_requires_session(client: TestClient):
    body = {"currentPassword": "a", "newPassword": "b" * 12}
    assert client.put("/api/v1/auth/password", json=body).status_code == 401
