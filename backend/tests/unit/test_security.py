import pytest

from app.core.security import (
    JWTError,
    create_access_token,
    decode_access_token,
    generate_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)


def test_bcrypt_password_hashing_and_verification():
    plain = "StrongPass123!"
    hashed_a = hash_password(plain)
    hashed_b = hash_password(plain)

    assert hashed_a != plain
    assert hashed_a.startswith("$2b$12$")
    assert hashed_a != hashed_b  # random per-password salt
    assert verify_password(plain, hashed_a) is True
    assert verify_password("WrongPass123!", hashed_a) is False


def test_jwt_access_token_round_trip():
    token = create_access_token(subject="user-123", role="CREATOR")
    payload = decode_access_token(token)

    assert payload["sub"] == "user-123"
    assert payload["role"] == "CREATOR"
    assert "exp" in payload


def test_invalid_jwt_raises_error():
    with pytest.raises(JWTError):
        decode_access_token("not.a.valid.jwt")


def test_refresh_token_generation_and_sha256_hashing():
    raw_1 = generate_refresh_token()
    raw_2 = generate_refresh_token()

    assert raw_1 != raw_2
    assert len(raw_1) >= 64

    digest = hash_refresh_token(raw_1)
    assert len(digest) == 64
    assert digest == hash_refresh_token(raw_1)
    assert digest != raw_1
