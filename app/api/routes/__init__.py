from fastapi import APIRouter

from routes.auth.routes import router as auth_router
from routes.users.routes import router as users_router

router = APIRouter()
router.include_router(auth_router)
router.include_router(users_router)
