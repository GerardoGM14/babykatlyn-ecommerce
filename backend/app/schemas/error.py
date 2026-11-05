from pydantic import BaseModel


class ErrorDetail(BaseModel):
    status: int
    code: str
    message: str
    reference: str
    fields: dict[str, str] | None = None


class ErrorResponse(BaseModel):
    error: ErrorDetail
