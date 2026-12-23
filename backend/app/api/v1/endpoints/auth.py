from fastapi import APIRouter, Response, status

from app.api.deps import AuthServiceDep, CurrentUser, SessionTokenDep, SettingsDep
from app.schemas.auth import LoginRequest, PasswordChange, UserOut

router = APIRouter(prefix="/auth")


@router.post("/login", response_model=UserOut)
def login(
    body: LoginRequest, response: Response, service: AuthServiceDep, settings: SettingsDep
) -> UserOut:
    user, token = service.login(body.email, body.password)
    response.set_cookie(
        settings.session_cookie_name,
        token,
        max_age=settings.session_days * 24 * 3600,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        path=settings.api_prefix,
    )
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response, service: AuthServiceDep, token: SessionTokenDep, settings: SettingsDep
) -> None:
    service.logout(token)
    response.delete_cookie(
        settings.session_cookie_name,
        path=settings.api_prefix,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
    )


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> UserOut:
    return user


@router.put("/password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(body: PasswordChange, service: AuthServiceDep, token: SessionTokenDep) -> None:
    service.change_password(token, body.current_password, body.new_password)
