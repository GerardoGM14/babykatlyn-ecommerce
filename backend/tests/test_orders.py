"""Checkout de la tienda y gestión de pedidos en el admin."""

import json

from fastapi.testclient import TestClient

from tests.helpers import png

ADMIN = "/api/v1/admin"


def order_body(**overrides) -> dict:
    return {
        "customerName": "  María   López ",
        "phone": "+51 987 654 321",
        "deliveryType": "lima",
        "district": "Miraflores",
        "address": "Av. Larco 123",
        "reference": "Frente al parque",
        "items": [{"slug": "vel003", "size": None, "quantity": 1}],
        **overrides,
    }


def place(client: TestClient, body: dict, voucher: bytes | None = None):
    return client.post(
        "/api/v1/pedidos",
        data={"pedido": json.dumps(body)},
        files={"voucher": ("voucher.jpg", voucher if voucher is not None else png(), "image/jpeg")},
    )


def store_product(client: TestClient, slug: str) -> dict:
    return client.get(f"/api/v1/catalogo/productos/{slug}").json()


def test_order_uses_database_prices_and_charges_lima_delivery(client: TestClient):
    product = store_product(client, "vel003")
    size = product["sizes"][0]
    body = order_body(items=[{"slug": "vel003", "size": size, "quantity": 2}])
    response = place(client, body)
    assert response.status_code == 201
    order = response.json()
    assert order["code"].startswith("BK-") and len(order["code"]) == 9
    assert order["firstName"] == "María"
    assert order["items"][0]["unitPrice"] == product["price"]
    assert order["subtotal"] == product["price"] * 2
    expected_shipping = 0 if product["price"] * 2 >= 200 else 10
    assert order["shipping"] == expected_shipping
    assert order["total"] == order["subtotal"] + order["shipping"]
    assert "phone" not in order and "address" not in order

    again = client.get(f"/api/v1/pedidos/{order['code'].lower()}")
    assert again.json()["code"] == order["code"]
    assert client.get("/api/v1/pedidos/BK-XXXXXX").status_code == 404


def test_free_shipping_counts_only_clothing(client: TestClient):
    product = store_product(client, "vel003")
    quantity = int(200 // product["price"]) + 1
    size = product["sizes"][0]
    order = place(
        client, order_body(items=[{"slug": "vel003", "size": size, "quantity": quantity}])
    ).json()
    assert order["shipping"] == 0

    socks = place(
        client,
        order_body(
            items=[{"slug": "10-pares-medias-animadas", "size": "3 - 8 años", "quantity": 8}]
        ),
    ).json()
    assert socks["subtotal"] >= 200
    assert socks["shipping"] == 10


def test_same_product_and_size_are_merged(client: TestClient):
    size = store_product(client, "vel003")["sizes"][0]
    line = {"slug": "vel003", "size": size, "quantity": 15}
    order = place(client, order_body(items=[line, line])).json()
    assert len(order["items"]) == 1
    assert order["items"][0]["quantity"] == 20


def test_order_validation(client: TestClient):
    size = store_product(client, "vel003")["sizes"][0]
    item = [{"slug": "vel003", "size": size, "quantity": 1}]
    cases = {
        "talla válida": order_body(items=[{"slug": "vel003", "size": "XXL", "quantity": 1}]),
        "ya no está disponible": order_body(items=[{"slug": "no-existe", "quantity": 1}]),
        "distrito y dirección": order_body(items=item, district=None),
        "ciudad, agencia y DNI": order_body(items=item, deliveryType="provincia"),
        "agencias disponibles": order_body(
            items=item,
            deliveryType="provincia",
            city="Arequipa",
            carrier="DHL",
            document="12345678",
        ),
        "recojo en tienda": order_body(items=item, deliveryType="recojo"),
        "celular válido": order_body(items=item, phone="12"),
    }
    for expected, body in cases.items():
        response = place(client, body)
        assert response.status_code == 422, expected
        assert expected in response.json()["error"]["message"], expected

    assert place(client, order_body(items=item), voucher=b"no es imagen").status_code == 422
    not_json = client.post(
        "/api/v1/pedidos", data={"pedido": "{"}, files={"voucher": ("v.jpg", png(), "image/jpeg")}
    )
    assert not_json.status_code == 422


def test_province_order_is_free_to_ship(client: TestClient):
    size = store_product(client, "vel003")["sizes"][0]
    body = order_body(
        items=[{"slug": "vel003", "size": size, "quantity": 1}],
        deliveryType="provincia",
        city="Arequipa",
        carrier="Shalom",
        document="12345678",
        district=None,
        address=None,
    )
    order = place(client, body).json()
    assert order["deliveryType"] == "provincia"
    assert order["shipping"] == 0


def test_admin_manages_orders(admin: TestClient):
    size = store_product(admin, "vel003")["sizes"][0]
    response = place(admin, order_body(items=[{"slug": "vel003", "size": size, "quantity": 1}]))
    code = response.json()["code"]

    page = admin.get(f"{ADMIN}/pedidos").json()
    assert page["total"] == 1
    assert page["counts"] == {"nuevo": 1, "pagado": 0, "enviado": 0, "entregado": 0, "cancelado": 0}
    summary = page["items"][0]
    assert (summary["code"], summary["customerName"], summary["phone"]) == (
        code,
        "María López",
        "51987654321",
    )
    assert admin.get(f"{ADMIN}/pedidos", params={"q": "maría"}).json()["total"] == 1
    assert admin.get(f"{ADMIN}/pedidos", params={"estado": "pagado"}).json()["total"] == 0

    detail = admin.get(f"{ADMIN}/pedidos/{code}").json()
    assert detail["address"] == "Av. Larco 123"
    assert detail["hasVoucher"] is True

    voucher = admin.get(f"{ADMIN}/pedidos/{code}/voucher")
    assert voucher.status_code == 200
    assert voucher.headers["content-type"] == "image/webp"

    updated = admin.patch(
        f"{ADMIN}/pedidos/{code}", json={"status": "pagado", "adminNote": " Yape verificado "}
    ).json()
    assert (updated["status"], updated["adminNote"]) == ("pagado", "Yape verificado")
    assert admin.get(f"{ADMIN}/pedidos").json()["counts"]["pagado"] == 1
    assert admin.patch(f"{ADMIN}/pedidos/{code}", json={"status": "raro"}).status_code == 422
    assert admin.get(f"{ADMIN}/pedidos/BK-XXXXXX").status_code == 404


def test_vouchers_are_private(client: TestClient):
    size = store_product(client, "vel003")["sizes"][0]
    code = place(
        client, order_body(items=[{"slug": "vel003", "size": size, "quantity": 1}])
    ).json()["code"]
    assert client.get(f"{ADMIN}/pedidos/{code}/voucher").status_code == 401
    assert client.get(f"{ADMIN}/pedidos").status_code == 401
