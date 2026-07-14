import base64
import hashlib
from cryptography.fernet import Fernet


def _get_fernet_key(secret_key: str) -> bytes:
    """
    Derive a valid 32-byte urlsafe base64 Fernet key from the raw secret key.
    """
    digest = hashlib.sha256(secret_key.encode("utf-8")).digest()
    return base64.urlsafe_b64encode(digest)


def encrypt_password(password: str, secret_key: str) -> str:
    """
    Encrypts a plaintext password string using Fernet symmetric encryption.
    Returns the encrypted token as a UTF-8 string.
    """
    if not password:
        return ""
    key = _get_fernet_key(secret_key)
    f = Fernet(key)
    return f.encrypt(password.encode("utf-8")).decode("utf-8")


def decrypt_password(encrypted_token: str, secret_key: str) -> str:
    """
    Decrypts a Fernet encrypted token string back to plaintext.
    Returns the decrypted plaintext password.
    """
    if not encrypted_token:
        return ""
    key = _get_fernet_key(secret_key)
    f = Fernet(key)
    return f.decrypt(encrypted_token.encode("utf-8")).decode("utf-8")
