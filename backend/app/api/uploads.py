from fastapi import UploadFile

from app.core.errors import InvalidDataError


def read_upload(upload: UploadFile, max_bytes: int) -> bytes:
    """Lee el archivo sin cargar más de lo permitido en memoria."""
    data = upload.file.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise InvalidDataError(f"El archivo pesa más de {max_bytes // (1024 * 1024)} MB.")
    return data
