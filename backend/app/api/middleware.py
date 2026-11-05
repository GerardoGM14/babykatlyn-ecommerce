from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from app.api.error_handlers import build_error_response
from app.core.errors import ServiceUnavailableError


class MaintenanceMiddleware(BaseHTTPMiddleware):
    """Con MAINTENANCE_MODE=true responde 503 a todo excepto al health check."""

    def __init__(self, app, enabled: bool, health_path: str) -> None:
        super().__init__(app)
        self._enabled = enabled
        self._health_path = health_path

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        if self._enabled and request.url.path != self._health_path:
            err = ServiceUnavailableError()
            response = build_error_response(err.status_code, err.code, err.message)
            response.headers["Retry-After"] = "600"
            return response
        return await call_next(request)
