"""Contraseñas (scrypt de la librería estándar) y tokens de sesión."""

import base64
import hashlib
import hmac
import secrets

# Los mismos parámetros que usa Django por defecto (16 MB de memoria por login).
# Se guardan junto al hash, así que se pueden subir más adelante sin invalidar contraseñas.
_N, _R, _P, _DKLEN = 2**14, 8, 1, 64


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def hash_password(password: str) -> str:
    """Devuelve 'scrypt$n$r$p$sal$hash' para guardar en la base."""
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=_N, r=_R, p=_P, dklen=_DKLEN)
    return f"scrypt${_N}${_R}${_P}${_b64(salt)}${_b64(digest)}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algorithm, n, r, p, salt, expected = stored.split("$")
        if algorithm != "scrypt":
            return False
        expected_bytes = base64.b64decode(expected)
        digest = hashlib.scrypt(
            password.encode(),
            salt=base64.b64decode(salt),
            n=int(n),
            r=int(r),
            p=int(p),
            dklen=len(expected_bytes),
        )
    except ValueError:
        return False
    return hmac.compare_digest(digest, expected_bytes)


# Hash de relleno: si el correo no existe se verifica igual, así la respuesta tarda lo mismo
# y no revela qué correos tienen cuenta.
DUMMY_PASSWORD_HASH = hash_password(secrets.token_urlsafe(16))


def new_session_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()
