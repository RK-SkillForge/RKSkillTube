from fastapi import APIRouter

from app.api.v1.endpoints import admin, auth, channels, users

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(admin.router)
api_router.include_router(channels.router)
