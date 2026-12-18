import hashlib
import secrets


def generate_session_token() -> str:
    """
    Generate a cryptographically secure session token.

    32 random bytes, URL-safe base64 encoded: ~43 chars.
    """
    return secrets.token_urlsafe(32)


def hash_session_token(token: str) -> str:
    """
    Hash a session token with SHA-256 for storage.

    The plaintext token lives only in the client cookie;
    the database stores this hash so a leak of the table
    cannot be used to impersonate a guest.
    """
    return hashlib.sha256(token.encode("utf-8")).hexdigest()