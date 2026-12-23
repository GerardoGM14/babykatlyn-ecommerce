# ---- base ----
FROM python:3.12-slim AS base
# Mirror de PyPI opcional (p. ej. el de la empresa): docker compose build --build-arg PIP_INDEX_URL=...
ARG PIP_INDEX_URL=https://pypi.org/simple
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_INDEX_URL=${PIP_INDEX_URL}
WORKDIR /app
# Parches de seguridad del sistema base (Trivy los revisa en el pipeline).
RUN apt-get update && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY alembic.ini docker-entrypoint.sh pyproject.toml ./
RUN sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh
COPY alembic ./alembic
COPY app ./app
EXPOSE 8000
ENTRYPOINT ["./docker-entrypoint.sh"]

# ---- dev: herramientas de test/lint y recarga en caliente ----
FROM base AS dev
COPY requirements-dev.txt .
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY tests ./tests
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# ---- prod ----
FROM base AS prod
# /data/media es un volumen: al crearlo vacío Docker copia estos permisos, así appuser puede escribir.
RUN useradd --create-home appuser \
    && mkdir -p /data/media/public /data/media/private \
    && chown -R appuser:appuser /data/media
USER appuser
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
