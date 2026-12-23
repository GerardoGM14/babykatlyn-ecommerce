from typing import Annotated

from fastapi import APIRouter, Form, UploadFile, status
from pydantic import ValidationError

from app.api.deps import OrderServiceDep, SettingsServiceDep
from app.api.uploads import read_upload
from app.core.errors import InvalidDataError
from app.core.validation import spanish_message
from app.schemas.order import OrderConfirmation, OrderInput
from app.services.media_service import MAX_BYTES

# Público: el checkout de la tienda.
router = APIRouter(prefix="/pedidos")


@router.post("", response_model=OrderConfirmation, status_code=status.HTTP_201_CREATED)
def create_order(
    pedido: Annotated[str, Form(max_length=20_000)],
    voucher: UploadFile,
    service: OrderServiceDep,
    settings: SettingsServiceDep,
) -> OrderConfirmation:
    """Multipart: `pedido` (JSON con datos e ítems) y `voucher` (captura del pago)."""
    try:
        data = OrderInput.model_validate_json(pedido)
    except ValidationError as e:
        first = e.errors()[0]
        field = ".".join(str(p) for p in first["loc"])
        raise InvalidDataError(f"Revisa tus datos ({field}): {spanish_message(first)}") from e
    return service.create(data, read_upload(voucher, MAX_BYTES), settings.get())


@router.get("/{code}", response_model=OrderConfirmation)
def get_order(code: str, service: OrderServiceDep) -> OrderConfirmation:
    return service.confirmation(code)
