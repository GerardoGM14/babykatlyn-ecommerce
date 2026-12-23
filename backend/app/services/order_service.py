"""Pedidos: la clienta compra desde la bolsa y sube su voucher; la dueña los revisa en el admin."""

import secrets
from decimal import Decimal
from pathlib import Path

from app.core.errors import InvalidDataError, NotFoundError
from app.models import Order, OrderItem
from app.repositories.order_repository import OrderRepository
from app.repositories.product_repository import ProductRepository
from app.schemas.content import StoreSettingsData
from app.schemas.order import (
    AdminOrderDetail,
    AdminOrderPage,
    AdminOrderSummary,
    OrderConfirmation,
    OrderInput,
    OrderItemOut,
    OrderPatch,
    OrderStatus,
)
from app.services.media_service import MediaStorage

# Sin 0/O ni 1/I/L: se dicta por WhatsApp sin confusiones.
CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
STATUSES: tuple[OrderStatus, ...] = ("nuevo", "pagado", "enviado", "entregado", "cancelado")


def new_code() -> str:
    return "BK-" + "".join(secrets.choice(CODE_ALPHABET) for _ in range(6))


def _items(order: Order) -> list[OrderItemOut]:
    return [
        OrderItemOut(
            product_slug=i.product_slug,
            product_name=i.product_name,
            code=i.code,
            size=i.size,
            unit_price=float(i.unit_price),
            quantity=i.quantity,
            image_url=i.image_url,
        )
        for i in order.items
    ]


def _summary_fields(order: Order) -> dict:
    return {
        "code": order.code,
        "status": order.status,
        "created_at": order.created_at,
        "customer_name": order.customer_name,
        "phone": order.phone,
        "delivery_type": order.delivery_type,
        "items_count": sum(i.quantity for i in order.items),
        "total": float(order.total),
    }


class OrderService:
    def __init__(
        self, orders: OrderRepository, products: ProductRepository, media: MediaStorage
    ) -> None:
        self._orders = orders
        self._products = products
        self._media = media

    # ---- Tienda ----
    @staticmethod
    def _check_delivery(data: OrderInput, settings: StoreSettingsData) -> None:
        if data.delivery_type == "lima" and not (data.district and data.address):
            raise InvalidDataError("Para el delivery en Lima indica distrito y dirección.")
        if data.delivery_type == "provincia":
            if not (data.city and data.carrier and data.document):
                raise InvalidDataError("Para envíos a provincia indica ciudad, agencia y DNI.")
            if data.carrier not in settings.province_carriers:
                raise InvalidDataError("Elige una de las agencias disponibles.")
        if data.delivery_type == "recojo" and not settings.pickup_available:
            raise InvalidDataError("El recojo en tienda no está disponible por ahora.")

    def create(
        self, data: OrderInput, voucher: bytes, settings: StoreSettingsData
    ) -> OrderConfirmation:
        self._check_delivery(data, settings)

        items: list[OrderItem] = []
        clothing: set[str] = set()
        for line in data.items:
            product = self._products.published_by_slug(line.slug)
            if product is None:
                raise InvalidDataError("Un producto de tu bolsa ya no está disponible. Revísala.")
            if product.sizes and line.size not in product.sizes:
                raise InvalidDataError(f"Elige una talla válida para {product.name}.")
            size = line.size if product.sizes else None
            same = next(
                (i for i in items if i.product_slug == product.slug and i.size == size), None
            )
            if same:
                same.quantity = min(20, same.quantity + line.quantity)
            else:
                items.append(
                    OrderItem(
                        product_slug=product.slug,
                        product_name=product.name,
                        code=product.code,
                        size=size,
                        unit_price=product.price,
                        quantity=line.quantity,
                        image_url=product.image_url,
                    )
                )
            if product.category.is_clothing:
                clothing.add(product.slug)

        subtotal = sum((i.unit_price * i.quantity for i in items), Decimal("0"))
        clothing_subtotal = sum(
            (i.unit_price * i.quantity for i in items if i.product_slug in clothing), Decimal("0")
        )
        free = Decimal(str(settings.free_shipping_from))
        shipping = Decimal("0")
        # Provincia: el envío se paga en la agencia al recoger. Recojo en tienda: gratis.
        if data.delivery_type == "lima" and clothing_subtotal < free:
            shipping = Decimal(str(settings.lima_delivery_fee))

        voucher_path = self._media.save_voucher(voucher)
        code = new_code()
        while self._orders.code_taken(code):
            code = new_code()

        order = Order(
            code=code,
            status="nuevo",
            items=items,
            subtotal=subtotal,
            shipping=shipping,
            total=subtotal + shipping,
            voucher_path=voucher_path,
            **data.model_dump(exclude={"items"}),
        )
        self._orders.add(order)
        self._orders.save()
        return self.confirmation(code)

    def confirmation(self, code: str) -> OrderConfirmation:
        order = self._orders.get(code.upper())
        if order is None:
            raise NotFoundError("No encontramos ese pedido.")
        return OrderConfirmation(
            code=order.code,
            status=order.status,
            created_at=order.created_at,
            first_name=order.customer_name.split()[0],
            delivery_type=order.delivery_type,
            items=_items(order),
            subtotal=float(order.subtotal),
            shipping=float(order.shipping),
            total=float(order.total),
        )

    # ---- Admin ----
    def list_orders(
        self, status: OrderStatus | None, search: str, page: int, size: int
    ) -> AdminOrderPage:
        orders, total = self._orders.page(status, search.strip(), (page - 1) * size, size)
        counts = self._orders.counts_by_status()
        return AdminOrderPage(
            items=[AdminOrderSummary(**_summary_fields(o)) for o in orders],
            total=total,
            counts={s: counts.get(s, 0) for s in STATUSES},
        )

    def _get(self, code: str) -> Order:
        order = self._orders.get(code.upper())
        if order is None:
            raise NotFoundError("El pedido no existe.")
        return order

    def detail(self, code: str) -> AdminOrderDetail:
        order = self._get(code)
        return AdminOrderDetail(
            **_summary_fields(order),
            document=order.document,
            district=order.district,
            address=order.address,
            reference=order.reference,
            city=order.city,
            carrier=order.carrier,
            notes=order.notes,
            admin_note=order.admin_note,
            has_voucher=bool(order.voucher_path),
            subtotal=float(order.subtotal),
            shipping=float(order.shipping),
            items=_items(order),
        )

    def update(self, code: str, patch: OrderPatch) -> AdminOrderDetail:
        order = self._get(code)
        if patch.status is not None:
            order.status = patch.status
        if patch.admin_note is not None:
            order.admin_note = patch.admin_note.strip() or None
        self._orders.save()
        return self.detail(code)

    def voucher(self, code: str) -> Path:
        order = self._get(code)
        if not order.voucher_path:
            raise NotFoundError("Este pedido no tiene voucher.")
        return self._media.private_file(order.voucher_path)
