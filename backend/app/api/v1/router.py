from fastapi import APIRouter

from app.api.v1.endpoints import admin_products, admin_store, auth, catalog, health, orders

api_router = APIRouter()
api_router.include_router(health.router, tags=["health"])
api_router.include_router(auth.router, tags=["auth"])
api_router.include_router(catalog.router, tags=["catálogo (tienda)"])
api_router.include_router(orders.router, tags=["pedidos (tienda)"])
api_router.include_router(admin_products.router, tags=["admin · productos"])
api_router.include_router(admin_store.router)
