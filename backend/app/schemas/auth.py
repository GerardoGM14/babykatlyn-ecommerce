from typing import Literal

from pydantic import Field

from app.schemas.base import CamelModel


class LoginRequest(CamelModel):
    email: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=200)


class UserOut(CamelModel):
    id: str
    name: str
    email: str
    role: Literal["admin", "editor"]


class PasswordChange(CamelModel):
    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(min_length=10, max_length=200)
