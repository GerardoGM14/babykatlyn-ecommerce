# Baby Katlyn — e-commerce

[English](README.md) · **Español**

Tienda online de **Baby Katlyn**, marca peruana de ropa para niñas (0 a 10 años, más accesorios).
Las clientas recorren el catálogo, agregan prendas a su bolsa y pagan por Yape o transferencia
(subiendo la captura del voucher) o envían el pedido por WhatsApp.

> **Repositorio privado.** Software propietario: ver [LICENSE](LICENSE).

## Tecnologías

| Parte | Tecnología |
|---|---|
| Tienda (`frontend/tienda`) | Astro 7 (renderizado en servidor con Node) + islas React 18 + Tailwind CSS v4 |
| Panel admin (`frontend/admin`) | React 18 + TypeScript + Vite + React Router + Tailwind CSS v4 |
| UI compartida (`frontend/packages/ui`) | Paleta de la marca, íconos y componentes base de ambas apps |
| Backend (`backend`) | FastAPI + SQLAlchemy 2 + Alembic |
| Base de datos | PostgreSQL 16 |
| Infraestructura | Docker Compose (nginx en producción) |

## Funcionalidades

**Tienda**
- Inicio con carrusel de banners, categorías en círculos, grilla “Para ti” y sección “¿Cómo comprar?”.
- Páginas de categoría con filtro por subcategoría y paginación; ficha de producto con tallas por edad,
  detalles del producto, envíos y pagos.
- Bolsa en el navegador y checkout en `/bolsa`: datos de entrega (Lima, provincia o recojo), pago por
  Yape/transferencia con subida del voucher y confirmación con código de pedido (`/pedido/BK-…`).
- Favoritos en el navegador; “Pedir por WhatsApp” con el detalle ya escrito.
- Banners, WhatsApp, envíos, pagos, dirección y redes salen de la configuración del admin.
- Skeletons mientras carga el contenido (islas de servidor de Astro).
- Páginas de error con la marca: 404, 500, 403 y mantenimiento (503).
- HTML generado en el servidor para SEO y vista previa de enlaces (Open Graph) en WhatsApp e Instagram.

**Panel admin** (en `/admin`)
- Sidebar colapsable, migas de pan, toasts abajo a la derecha, skeletons y paginación.
- Productos: búsqueda y filtros, crear y editar (foto, categoría, tallas, precios), exclusivo, ocultar,
  rebajar y eliminar con deshacer.
- Categorías (orden del menú, subcategorías con renombrado), banners del carrusel con vista previa,
  pedidos con voucher y estados, importar/exportar Excel y configuración de la tienda y la contraseña.
- Resumen con accesos rápidos, pedidos por revisar y productos sin foto. Todo responsive.

**Backend**
- API FastAPI en capas, con un único formato de error y código de referencia rastreable.
- PostgreSQL con migraciones Alembic; modo mantenimiento que responde 503.
- Login del panel con sesión en cookie httpOnly (contraseñas con scrypt; en la base solo el hash del token).
- API del admin (`/api/v1/admin/...`): productos, categorías, banners, configuración, pedidos y Excel.
- API pública para la tienda: catálogo, banners, configuración y pedidos (los precios se recalculan en el
  servidor). Fotos en WebP servidas en `/api/v1/media`; los vouchers son privados.
- Carga inicial al arrancar: categorías, los 460 productos de Canva y la cuenta de administración.

### Estado actual

La tienda y el admin trabajan contra el backend: catálogo, banners, configuración y pedidos viven en
PostgreSQL, y lo que la dueña cambia en el admin se ve al momento en la tienda. Las fotos subidas y los
vouchers se guardan en el volumen `media`.
La cuenta del panel se crea en el primer arranque con `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`.
Los 460 productos importados de Canva se cargan desde `backend/app/seed/`; `@bk/seed` queda para las pruebas
del frontend. Si la API está en mantenimiento o no responde, la tienda muestra la página de mantenimiento.
El siguiente paso es el pago: datos de la clienta, subida del voucher y aviso del pedido.

## Cómo levantarlo

Requisito: Docker Desktop.

```bash
cp .env.example .env
docker compose up --build
```

| Servicio | URL |
|---|---|
| Tienda (recarga en caliente) | http://localhost:4321 |
| Admin (recarga en caliente) | http://localhost:5174/admin/ |
| API | http://localhost:8000/api/v1 — documentación en `/api/v1/docs` |
| PostgreSQL | `localhost:5432` |

La tienda y el admin necesitan el backend (el catálogo sale de la API); `docker compose up` levanta todo.

Producción local (nginx sirve la tienda en `/`, el admin en `/admin/` y redirige `/api/`):

```bash
docker compose --profile prod up --build   # → http://localhost:8080
```

> Si `pip` falla con un error de SSL al construir el backend (frecuente detrás de proxies
> corporativos), define `PIP_INDEX_URL` en `.env` con un mirror de PyPI permitido y reconstruye.

> En Docker Desktop (Windows/macOS) los cambios de archivos se detectan por sondeo
> (`WATCH_POLLING=true` en `docker-compose.yml`).

## Estructura

```
backend/
  app/
    api/            # Presentación: routers, dependencias, middleware, manejo de errores
    services/       # Lógica de negocio (no conoce HTTP)
    repositories/   # Acceso a datos
    models/         # Tablas SQLAlchemy
    schemas/        # Contratos Pydantic de entrada/salida
    db/             # Motor, sesión y Base declarativa
    core/           # Configuración, logging, errores de dominio
  alembic/          # Migraciones
  tests/
frontend/                 # workspace npm
  packages/ui/            # Marca: tema Tailwind, íconos, Button, Skeleton, Sticker…
  packages/seed/          # Catálogo inicial + categorías de la tienda
    tools/                # Scripts para reimportar desde Canva (parse.py → extract.py)
  tienda/                 # Tienda (Astro)
    src/
      pages/              # Rutas: inicio, categoría, producto, páginas de error
      layouts/            # BaseLayout (SEO/Open Graph), StoreLayout (cabecera + pie)
      features/<feature>/
        model/            # Tipos y reglas puras
        api/              # Acceso a datos (hoy el seed, luego la API)
        services/         # Casos de uso que usan las páginas
        components/       # .astro (servidor) y .tsx (islas interactivas)
      shared/             # config, políticas de la tienda, utilidades
  admin/                  # Panel admin (SPA React bajo /admin)
    src/
      app/                # Router, providers, layout (sidebar, topbar)
      features/<feature>/ # auth, dashboard, products, errors…
        model | api | hooks | components | pages
      shared/             # ui (toast, migas de pan, paginación), api, lib
```

Regla de dependencias (nunca al revés):

- Backend: `api → services → repositories → models/db`
- Tienda: `pages → components → services → api → model`
- Admin: `app → features → shared`

## Manejo de errores

Todos los errores del backend tienen el mismo formato:

```json
{ "error": { "status": 404, "code": "not_found", "message": "…", "reference": "KTL-404-7F3A" } }
```

`reference` también va en la cabecera `X-Error-Reference` y en los logs, para que la clienta pueda
dictarlo por WhatsApp. Con `MAINTENANCE_MODE=true` la API responde 503 (salvo `/health`) y la tienda
muestra su página de mantenimiento.

## CI/CD

Un único **Pipeline** (`.github/workflows/ci.yml`):

- **En cada pull request**: chequeo de tipos, Vitest, builds, ruff, pytest, Trivy (dependencias, secretos y
  configuración) y SonarQube.
- **En cada push a `main`** (o a mano con *Run workflow*): lo anterior y, si todo está en verde, construye las imágenes
  `backend`, `tienda` y `web`, las sube a GHCR, las analiza con Trivy y despliega en el VPS mediante un runner propio.

Configuración (variables, secretos y runner del VPS): [documentacion/despliegue/ci-cd.md](documentacion/despliegue/ci-cd.md).

## Comandos útiles

```bash
# Tests y lint del backend
docker compose run --rm --no-deps --entrypoint "" backend pytest -q
docker compose run --rm --no-deps --entrypoint "" backend ruff check app tests

# Migraciones
docker compose exec backend alembic revision --autogenerate -m "crear tabla productos"
docker compose exec backend alembic upgrade head

# Pruebas del frontend (Vitest) con cobertura
docker compose run --rm --no-deps tienda sh -c "cd .. && npm run test:coverage"

# Build del frontend (incluye chequeo de tipos: astro check / tsc)
docker compose run --rm --no-deps tienda npm run build
docker compose run --rm --no-deps admin npm run build
```

Para tener autocompletado en el editor fuera de Docker, ejecuta `npm install` dentro de `frontend/` (Node 22+).

## Marca

Paleta única tomada del logo, definida en `frontend/packages/ui/src/styles/theme.css`
(la paleta por defecto de Tailwind está desactivada):

| Token | Hex | | Token | Hex |
|---|---|---|---|---|
| `rosa` | `#A85A6A` | | `rosa-logo` | `#F4DEDD` |
| `rosa-oscuro` | `#8E4757` | | `rosa-corazon` | `#E7B9BC` |
| `cacao` | `#4A3A36` | | `rosa-niebla` | `#FBEFEE` |
| `cacao-suave` | `#7A6862` | | `osito` | `#F3E8DE` |
| `linea` | `#EFE3E1` | | `crema` | `#FFFBF8` |

Tipografía: Albert Sans. Sin degradados ni sombras externas. El contenido carga con skeletons.

## Convenciones

- [Conventional Commits](https://www.conventionalcommits.org/es/): `feat:`, `fix:`, `chore:`, `docs:`,
  `refactor:`, `test:`, `style:` — con alcance opcional, p. ej. `feat(tienda): …`, `fix(admin): …`.
- Los textos de la interfaz van en español (Perú); los identificadores del código, en inglés.

## Licencia

Propietaria — todos los derechos reservados. Ver [LICENSE](LICENSE).
