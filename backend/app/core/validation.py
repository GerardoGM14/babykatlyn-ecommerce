"""Mensajes de validación en español (pydantic los da en inglés)."""

from typing import Any


def _num(value: Any) -> Any:
    """0.0 → 0, 2.5 → 2.5 (pydantic convierte los límites a float)."""
    return int(value) if isinstance(value, float) and value.is_integer() else value


def spanish_message(error: dict[str, Any]) -> str:
    ctx = {k: _num(v) for k, v in (error.get("ctx") or {}).items()}
    kind = error.get("type", "")
    messages = {
        "missing": "Es obligatorio.",
        "string_too_short": f"Debe tener al menos {ctx.get('min_length')} caracteres.",
        "string_too_long": f"Debe tener como máximo {ctx.get('max_length')} caracteres.",
        "too_short": f"Debe tener al menos {ctx.get('min_length')} elementos.",
        "too_long": f"Debe tener como máximo {ctx.get('max_length')} elementos.",
        "greater_than": f"Debe ser mayor que {ctx.get('gt')}.",
        "greater_than_equal": f"Debe ser {ctx.get('ge')} o más.",
        "less_than": f"Debe ser menor que {ctx.get('lt')}.",
        "less_than_equal": f"Debe ser como máximo {ctx.get('le')}.",
        "float_parsing": "Debe ser un número.",
        "float_type": "Debe ser un número.",
        "int_parsing": "Debe ser un número entero.",
        "int_type": "Debe ser un número entero.",
        "bool_parsing": "Debe ser sí o no.",
        "literal_error": "Valor no permitido.",
        "string_type": "Debe ser texto.",
        "list_type": "Debe ser una lista.",
        "json_invalid": "Los datos no tienen un formato válido.",
    }
    if kind == "value_error":
        return str(ctx.get("error") or error.get("msg", "Valor no válido."))
    return messages.get(kind, "Valor no válido.")
