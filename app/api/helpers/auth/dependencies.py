from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from helpers.auth.nextauth import InvalidTokenError, decode_session_token, session_cookie_name
from clients.database import get_db
from models import User
from settings import NEXTAUTH_SECRET, NEXTAUTH_URL


def _extract_token(request: Request) -> str | None:
    """Find the NextAuth token: `Token` header (server-to-server), Bearer header, or the session cookie."""
    if token := request.headers.get("token"):
        return token
    auth_header = request.headers.get("authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.removeprefix("Bearer ")
    return request.cookies.get(session_cookie_name(NEXTAUTH_URL))


def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    """Route dependency: the signed-in user, or 401."""
    unauthorized = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    token = _extract_token(request)
    if not token:
        raise unauthorized
    try:
        claims = decode_session_token(token, NEXTAUTH_SECRET)
    except InvalidTokenError:
        raise unauthorized from None

    user_id = claims.get("id") or claims.get("sub")
    user = db.get(User, user_id) if user_id else None
    if user is None:
        raise unauthorized
    return user
