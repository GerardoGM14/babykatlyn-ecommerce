#!/bin/sh
set -e

# Aplica las migraciones pendientes antes de levantar la API.
alembic upgrade head

exec "$@"
