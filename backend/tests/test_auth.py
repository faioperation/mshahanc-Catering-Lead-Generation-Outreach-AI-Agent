import pytest
import hashlib
from unittest.mock import AsyncMock, patch, MagicMock
from httpx import AsyncClient
from jose import jwt
from app.models.user import User
from app.core.security import get_password_hash, create_refresh_token, JWT_SECRET_KEY, ALGORITHM

@pytest.mark.anyio
@patch("app.api.v1.endpoints.auth.select")
async def test_auth_login_success(
    mock_select: MagicMock,
    async_client: AsyncClient,
    mock_db_session: AsyncMock
) -> None:
    # 1. Setup mock user database query
    mock_user = User(
        id=1,
        email="admin@cateringoutreach.com",
        hashed_password=get_password_hash("adminpassword123"),
        is_active=True
    )
    # Configure select result mock
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = mock_user
    mock_db_session.execute = AsyncMock(return_value=mock_result)

    # 2. POST login
    payload = {"email": "admin@cateringoutreach.com", "password": "adminpassword123"}
    response = await async_client.post("/api/v1/auth/login", json=payload)
    
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"

@pytest.mark.anyio
@patch("app.api.v1.endpoints.auth.select")
async def test_auth_login_incorrect_password(
    mock_select: MagicMock,
    async_client: AsyncClient,
    mock_db_session: AsyncMock
) -> None:
    # 1. Setup mock user database query
    mock_user = User(
        id=1,
        email="admin@cateringoutreach.com",
        hashed_password=get_password_hash("adminpassword123"),
        is_active=True
    )
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = mock_user
    mock_db_session.execute = AsyncMock(return_value=mock_result)

    # 2. POST login with wrong password
    payload = {"email": "admin@cateringoutreach.com", "password": "wrongpassword"}
    response = await async_client.post("/api/v1/auth/login", json=payload)
    
    assert response.status_code == 400
    assert response.json()["detail"] == "Incorrect email or password"

@pytest.mark.anyio
@patch("app.api.v1.endpoints.auth.select")
async def test_auth_refresh_success(
    mock_select: MagicMock,
    async_client: AsyncClient,
    mock_db_session: AsyncMock
) -> None:
    # 1. Create a real refresh token
    refresh_token = create_refresh_token(subject=1)
    hashed_refresh = hashlib.sha256(refresh_token.encode("utf-8")).hexdigest()

    mock_user = User(
        id=1,
        email="admin@cateringoutreach.com",
        hashed_password=get_password_hash("adminpassword123"),
        is_active=True,
        hashed_refresh_token=hashed_refresh
    )
    
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = mock_user
    mock_db_session.execute = AsyncMock(return_value=mock_result)

    # 2. POST refresh
    payload = {"refresh_token": refresh_token}
    response = await async_client.post("/api/v1/auth/refresh", json=payload)
    
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data

@pytest.mark.anyio
async def test_auth_me_endpoint(
    async_client: AsyncClient
) -> None:
    # Dependency override for get_current_user returns a user, so GET /me should work
    response = await async_client.get("/api/v1/auth/me")
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "admin@cateringoutreach.com"
    assert data["is_active"] is True
