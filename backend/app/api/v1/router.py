from fastapi import APIRouter

<<<<<<< HEAD
from app.api.v1.endpoints import admin, auth, channels, users
=======
from app.api.v1.endpoints import admin, auth, users
>>>>>>> upstream/main

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(admin.router)
<<<<<<< HEAD
api_router.include_router(channels.router)
=======
>>>>>>> upstream/main
