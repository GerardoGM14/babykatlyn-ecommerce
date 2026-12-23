# Baby Katlyn — e-commerce

**English** · [Español](README.es.md)

Online store for **Baby Katlyn**, a Peruvian girls' clothing brand (ages 0–10, plus accessories).
Customers browse the catalog, add items to their bag and either pay by Yape / bank transfer
(uploading the payment voucher) or send the order through WhatsApp.

> **Private repository.** Proprietary software — see [LICENSE](LICENSE).

## Stack

| Part | Technology |
|---|---|
| Store (`frontend/tienda`) | Astro 7 (server-side rendering on Node) + React 18 islands + Tailwind CSS v4 |
| Admin panel (`frontend/admin`) | React 18 + TypeScript + Vite + React Router + Tailwind CSS v4 |
| Shared UI (`frontend/packages/ui`) | Brand palette, icons and base components used by both apps |
| Backend (`backend`) | FastAPI + SQLAlchemy 2 + Alembic |
| Database | PostgreSQL 16 |
| Infrastructure | Docker Compose (nginx in production) |

## Features

**Store**
- Home with banner carousel, category circles, “For you” grid and “How to buy” section.
- Category pages with sub-category filters and pagination; product pages with age-based sizes,
  product details, shipping and payment info.
- Bag and favorites stored in the browser; “Order via WhatsApp” with the product details pre-filled.
- Skeleton loaders while content loads (Astro server islands).
- Branded error pages: 404, 500, 403 and maintenance (503).
- Server-rendered HTML for SEO and link previews (Open Graph) on WhatsApp / Instagram.

**Admin panel** (served under `/admin`)
- Collapsible sidebar, breadcrumbs, bottom-right toasts, skeleton loaders and pagination.
- Products table with search, filters (category, visibility, exclusive, missing photo),
  “exclusive” flag (sold by series, own price), show/hide and delete with undo.
- Dashboard with shortcuts and the list of products still missing a photo.

**Backend**
- Layered FastAPI API with a single error format and traceable error references.
- PostgreSQL with Alembic migrations; maintenance mode that returns 503.
- Admin login with an httpOnly session cookie (scrypt passwords; only the token hash is stored).
- Admin API (`/api/v1/admin/...`): products, categories, banners, store settings, orders and Excel
  import/export. Public API for the store: catalog, banners, settings and orders (prices are recomputed
  server-side). Photos are served as WebP from `/api/v1/media`; vouchers stay private.
- Initial load on startup: categories, the 460 Canva products and the admin account.

### Current status

The store and the admin work against the backend: catalog, banners, settings and orders live in
PostgreSQL, and whatever the owner changes in the admin shows up in the store right away. Uploaded photos
and payment vouchers are stored in the `media` volume. Customers check out at `/bolsa` (delivery details,
Yape/bank transfer with voucher upload) and get an order code; the owner manages orders in the admin. The admin account is created on first startup from `ADMIN_EMAIL` and `ADMIN_PASSWORD`
in `.env`. The 460 products imported from Canva are loaded from `backend/app/seed/`; `@bk/seed` remains for
frontend tests. If the API is in maintenance or unreachable, the store shows the maintenance page.
Checkout (customer details, voucher upload, order notifications) is the next milestone.

## Getting started

Requirements: Docker Desktop.

```bash
cp .env.example .env
docker compose up --build
```

| Service | URL |
|---|---|
| Store (hot reload) | http://localhost:4321 |
| Admin (hot reload) | http://localhost:5174/admin/ |
| API | http://localhost:8000/api/v1 — docs at `/api/v1/docs` |
| PostgreSQL | `localhost:5432` |

The store and the admin need the backend (the catalog comes from the API); `docker compose up` starts everything.

Local production build (nginx serves the store at `/`, the admin at `/admin/` and proxies `/api/`):

```bash
docker compose --profile prod up --build   # → http://localhost:8080
```

> If `pip` fails with an SSL handshake error while building the backend (common behind corporate
> proxies), set `PIP_INDEX_URL` in `.env` to an allowed PyPI mirror and rebuild.

> On Docker Desktop (Windows/macOS) file changes are detected by polling (`WATCH_POLLING=true`
> in `docker-compose.yml`).

## Project structure

```
backend/
  app/
    api/            # Presentation: routers, dependencies, middleware, error handlers
    services/       # Business logic (HTTP-agnostic)
    repositories/   # Data access
    models/         # SQLAlchemy tables
    schemas/        # Pydantic request/response contracts
    db/             # Engine, session, declarative base
    core/           # Settings, logging, domain errors
  alembic/          # Migrations
  tests/
frontend/                 # npm workspace
  packages/ui/            # Brand: Tailwind theme, icons, Button, Skeleton, Sticker…
  packages/seed/          # Initial catalog + store categories
    tools/                # Scripts to re-import from Canva (parse.py → extract.py)
  tienda/                 # Store (Astro)
    src/
      pages/              # Routes: home, category, product, error pages
      layouts/            # BaseLayout (SEO/Open Graph), StoreLayout (header + footer)
      features/<feature>/
        model/            # Types and pure rules
        api/              # Data access (seed today, API later)
        services/         # Use cases consumed by pages
        components/       # .astro (server) and .tsx (interactive islands)
      shared/             # config, store policies, utilities
  admin/                  # Admin panel (React SPA under /admin)
    src/
      app/                # Router, providers, layout (sidebar, topbar)
      features/<feature>/ # auth, dashboard, products, errors…
        model | api | hooks | components | pages
      shared/             # ui (toast, breadcrumbs, pagination), api, lib
```

Dependency rule (never the other way around):

- Backend: `api → services → repositories → models/db`
- Store: `pages → components → services → api → model`
- Admin: `app → features → shared`

## Error handling

Every backend error uses the same shape:

```json
{ "error": { "status": 404, "code": "not_found", "message": "…", "reference": "KTL-404-7F3A" } }
```

`reference` is also sent in the `X-Error-Reference` header and written to the logs, so a customer
can quote it on WhatsApp. With `MAINTENANCE_MODE=true` the API answers 503 (except `/health`)
and the store shows its maintenance page.

## CI/CD

A single **Pipeline** (`.github/workflows/ci.yml`):

- **On every pull request**: type checks, Vitest, builds, ruff, pytest, Trivy (dependencies, secrets, config)
  and SonarQube.
- **On every push to `main`** (or manually with *Run workflow*): all of the above and, if everything is green, it builds
  the `backend`, `tienda` and `web` images, pushes them to GHCR, scans them with Trivy and deploys to the VPS through a
  self-hosted runner.

Setup (variables, secrets, VPS runner): [documentacion/despliegue/ci-cd.md](documentacion/despliegue/ci-cd.md).

## Useful commands

```bash
# Backend tests and lint
docker compose run --rm --no-deps --entrypoint "" backend pytest -q
docker compose run --rm --no-deps --entrypoint "" backend ruff check app tests

# Migrations
docker compose exec backend alembic revision --autogenerate -m "create products table"
docker compose exec backend alembic upgrade head

# Frontend tests (Vitest) with coverage
docker compose run --rm --no-deps tienda sh -c "cd .. && npm run test:coverage"

# Frontend build (includes type checking: astro check / tsc)
docker compose run --rm --no-deps tienda npm run build
docker compose run --rm --no-deps admin npm run build
```

To get editor IntelliSense outside Docker, run `npm install` inside `frontend/` (Node 22+).

## Brand

Single palette taken from the logo, defined in `frontend/packages/ui/src/styles/theme.css`
(Tailwind's default palette is disabled):

| Token | Hex | | Token | Hex |
|---|---|---|---|---|
| `rosa` | `#A85A6A` | | `rosa-logo` | `#F4DEDD` |
| `rosa-oscuro` | `#8E4757` | | `rosa-corazon` | `#E7B9BC` |
| `cacao` | `#4A3A36` | | `rosa-niebla` | `#FBEFEE` |
| `cacao-suave` | `#7A6862` | | `osito` | `#F3E8DE` |
| `linea` | `#EFE3E1` | | `crema` | `#FFFBF8` |

Typeface: Albert Sans. No gradients and no drop shadows. Content loads with skeletons.

## Conventions

- [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `chore:`, `docs:`,
  `refactor:`, `test:`, `style:` — optional scope, e.g. `feat(tienda): …`, `fix(admin): …`.
- UI copy is in Spanish (Peru); code identifiers are in English.

## License

Proprietary — all rights reserved. See [LICENSE](LICENSE).
