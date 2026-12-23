#!/bin/sh
set -e

# Aplica las migraciones pendientes antes de levantar la API.
alembic upgrade head

# Carga inicial idempotente: categorías, catálogo y cuenta de administración (solo lo que falte).
python -m app.seed

exec "$@"
