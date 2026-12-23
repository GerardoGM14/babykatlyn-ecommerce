"""Traduce cualquier excepción a un ErrorResponse uniforme.

El frontend usa `error.status` para elegir qué página de error mostrar y
`error.reference` para que la clienta pueda reportar el problema.
"""

import logging
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.errors import AppError, new_reference
from app.core.validation import spanish_message
from app.schemas.error import ErrorDetail, ErrorResponse

logger = logging.getLogger("app.errors")

DEFAULT_MESSAGES: dict[int, tuple[str, str]] = {
    400: ("bad_request", "La solicitud no es válida."),
    401: ("unauthorized", "Necesitas iniciar sesión."),
    403: ("forbidden", "No tienes permiso para acceder a este recurso."),
    404: ("not_found", "El recurso solicitado no existe."),
    405: ("method_not_allowed", "Método no permitido."),
    422: ("validation_error", "Algunos datos no son válidos."),
    429: ("too_many_requests", "Demasiadas solicitudes. Intenta en un momento."),
    503: ("service_unavailable", "Estamos en mantenimiento. Vuelve en un ratito."),
}


def build_error_response(
    status_code: int,
    code: str,
    message: str,
    fields: dict[str, str] | None = None,
) -> JSONResponse:
    reference = new_reference(status_code)
    body = ErrorResponse(
        error=ErrorDetail(
            status=status_code, code=code, message=message, reference=reference, fields=fields
        )
    )
    return JSONResponse(
        status_code=status_code,
        content=body.model_dump(exclude_none=True),
        headers={"X-Error-Reference": reference},
    )


async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    response = build_error_response(exc.status_code, exc.code, exc.message)
    logger.warning(
        "%s %s -> %s [%s]",
        request.method,
        request.url.path,
        exc.status_code,
        response.headers["X-Error-Reference"],
    )
    return response


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    code, default_message = DEFAULT_MESSAGES.get(exc.status_code, ("http_error", "Error HTTP."))
    try:
        standard_phrase = HTTPStatus(exc.status_code).phrase
    except ValueError:
        standard_phrase = ""
    custom = isinstance(exc.detail, str) and exc.detail != standard_phrase
    message = exc.detail if custom else default_message
    return build_error_response(exc.status_code, code, message)


async def validation_error_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    fields = {
        ".".join(str(part) for part in err["loc"] if part != "body"): spanish_message(err)
        for err in exc.errors()
    }
    code, message = DEFAULT_MESSAGES[422]
    return build_error_response(422, code, message, fields=fields)


async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    response = build_error_response(500, "internal_error", "Ocurrió un error inesperado.")
    logger.exception(
        "Error no controlado en %s %s [%s]",
        request.method,
        request.url.path,
        response.headers["X-Error-Reference"],
    )
    return response


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, app_error_handler)
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_error_handler)
    app.add_exception_handler(Exception, unhandled_error_handler)
