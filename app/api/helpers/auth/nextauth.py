"""Read NextAuth (v4) session tokens.

NextAuth's JWT session is a JWE (alg "dir", enc "A256GCM") whose key is derived from NEXTAUTH_SECRET with
HKDF-SHA256. We derive the same key here so the API can trust tokens the UI forwards. Generating tokens is
NextAuth's job; this module only reads them.
"""

import json
import time
from typing import Any

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from joserfc import jwe
from joserfc.errors import JoseError
from joserfc.jwk import OctKey

# Hardcoded in NextAuth v4 (next-auth/src/jwt/index.ts)
_HKDF_INFO = b"NextAuth.js Generated Encryption Key"


class InvalidTokenError(Exception):
    pass


def derive_encryption_key(secret: str) -> bytes:
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=b"", info=_HKDF_INFO).derive(secret.encode())


def decode_session_token(token: str, secret: str) -> dict[str, Any]:
    """Decrypt a NextAuth session token and return its claims. Raises InvalidTokenError."""
    try:
        decrypted = jwe.decrypt_compact(token, OctKey.import_key(derive_encryption_key(secret)))
    except (JoseError, ValueError) as error:
        raise InvalidTokenError("Invalid token") from error

    try:
        claims = json.loads((decrypted.plaintext or b"").decode())
    except (json.JSONDecodeError, UnicodeDecodeError) as error:
        raise InvalidTokenError("Invalid token payload") from error

    if not isinstance(claims, dict):
        raise InvalidTokenError("Invalid token payload")
    exp = claims.get("exp")
    if isinstance(exp, (int, float)) and exp < time.time():
        raise InvalidTokenError("Token expired")
    return claims


def session_cookie_name(nextauth_url: str) -> str:
    prefix = "__Secure-" if nextauth_url.startswith("https://") else ""
    return f"{prefix}next-auth.session-token"
