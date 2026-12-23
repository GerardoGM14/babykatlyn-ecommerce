from fastapi.testclient import TestClient

from app.core.ages import filters_for, matches, overlaps, parse_age

STORE = "/api/v1/catalogo"


def test_parse_age_labels_from_the_catalog():
    assert parse_age("6 - 9 meses") == (6, 9)
    assert parse_age("3 meses") == (3, 4)
    assert parse_age("3 - 4 años") == (36, 60)
    assert parse_age("5 años") == (60, 72)
    assert parse_age("1 año") == (12, 24)
    assert parse_age("0-3 años") == (0, 48)
    assert parse_age("  6 a 9   meses ") == (6, 9)
    for not_an_age in ("AGOTADO", "21 (12.3cm)", "9 - 6 meses", "", "1" * 5000 + " meses x"):
        assert parse_age(not_an_age) is None


def test_ranges_overlap_only_when_they_share_months():
    assert overlaps((6, 9), (6, 9))
    assert not overlaps((6, 9), (9, 12))
    assert matches(["1 - 2 años"], parse_age("12 - 18 meses"))
    assert matches(["1 - 2 años"], parse_age("18 - 24 meses"))
    assert matches(["3 - 4 años"], parse_age("4 años"))
    assert not matches(["3 - 4 años"], parse_age("5 años"))
    assert not matches(["AGOTADO"], parse_age("4 años"))


def test_filters_per_category():
    baby = [f.label for f in filters_for("0-3 años")]
    assert baby == [
        "0 - 3 meses", "3 - 6 meses", "6 - 9 meses", "9 - 12 meses",
        "12 - 18 meses", "18 - 24 meses", "2 - 3 años",
    ]  # fmt: skip
    girl = filters_for("4-12 años")
    assert [f.label for f in girl] == [f"{n} años" for n in range(4, 13)]
    assert girl[0].slug == "4-anos"
    assert filters_for(None) == [] and filters_for("Talla única") == []


def test_categories_expose_age_filters_with_counts(client: TestClient):
    categories = {c["slug"]: c for c in client.get(f"{STORE}/categorias").json()}
    baby = categories["bebe-0-3"]["ageFilters"]
    assert baby[2] == {
        "slug": "6-9-meses",
        "label": "6 - 9 meses",
        "productCount": baby[2]["productCount"],
    }
    assert baby[2]["productCount"] > 0
    assert [f["slug"] for f in categories["nina-4-12"]["ageFilters"]][:2] == ["4-anos", "5-anos"]
    assert categories["accesorios"]["ageFilters"] == []


def test_filter_products_by_age_and_subcategory(client: TestClient):
    url = f"{STORE}/productos"
    page = client.get(url, params={"categoria": "bebe-0-3", "edad": "6-9-meses", "por_pagina": 200})
    body = page.json()
    assert body["total"] > 0
    assert all(matches(p["sizes"], (6, 9)) for p in body["items"])

    counts = {
        f["slug"]: f["productCount"]
        for f in client.get(f"{STORE}/categorias").json()[0]["ageFilters"]
    }
    assert body["total"] == counts["6-9-meses"]

    vintage = client.get(
        url, params={"categoria": "bebe-0-3", "subcategoria": "vintage", "edad": "6-9-meses"}
    ).json()
    assert vintage["total"] <= body["total"]
    assert {p["subcategory"] for p in vintage["items"]} <= {"Vintage"}

    paged = client.get(
        url, params={"categoria": "bebe-0-3", "edad": "6-9-meses", "por_pagina": 5, "pagina": 2}
    ).json()
    assert [p["slug"] for p in paged["items"]] == [p["slug"] for p in body["items"][5:10]]

    for bad in (
        {"categoria": "bebe-0-3", "edad": "99-anos"},
        {"categoria": "accesorios", "edad": "6-9-meses"},
    ):
        assert client.get(url, params=bad).json()["total"] == 0
