from fastapi import APIRouter, Depends

from helpers.auth.dependencies import get_current_user
from models import User
from schema.user import UserResponse

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserResponse)
def read_me(user: User = Depends(get_current_user)):
    return user
