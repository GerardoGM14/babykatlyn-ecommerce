"""Errores de dominio. Los servicios lanzan estas excepciones; la capa API las traduce a HTTP."""

import secrets


def new_reference(status_code: int) -> str:
    """Código corto que ve la clienta y que se busca en los logs, p. ej. KTL-404-7F3A."""
    return f"KTL-{status_code}-{secrets.token_hex(2).upper()}"


class AppError(Exception):
    status_code: int = 500
    code: str = "internal_error"
    message: str = "Ocurrió un error inesperado."

    def __init__(self, message: str | None = None) -> None:
        super().__init__(message or self.message)
        if message:
            self.message = message


class UnauthorizedError(AppError):
    status_code = 401
    code = "unauthorized"
    message = "Necesitas iniciar sesión."


class InvalidDataError(AppError):
    status_code = 422
    code = "validation_error"
    message = "Algunos datos no son válidos."


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"
    message = "El recurso solicitado no existe."


class ForbiddenError(AppError):
    status_code = 403
    code = "forbidden"
    message = "No tienes permiso para acceder a este recurso."


class ServiceUnavailableError(AppError):
    status_code = 503
    code = "service_unavailable"
    message = "Estamos en mantenimiento. Vuelve en un ratito."
