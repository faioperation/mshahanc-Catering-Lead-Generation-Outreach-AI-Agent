import pytest
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings as app_settings
from app.core.cryptography import encrypt_password, decrypt_password
from app.models.email_settings import EmailSettings
from app.models.lead import Lead
from app.models.lead_outreach_message import LeadOutreachMessage
from app.services.email_delivery_service import email_delivery_service


def test_cryptography_helpers() -> None:
    """Verifies that encrypting and decrypting SMTP passwords preserves the values."""
    secret = "my-test-secret-key-12345"
    raw_pass = "my-secure-smtp-password"

    encrypted = encrypt_password(raw_pass, secret)
    assert encrypted != raw_pass

    decrypted = decrypt_password(encrypted, secret)
    assert decrypted == raw_pass


@pytest.mark.anyio
@patch("app.api.v1.endpoints.settings.email_settings_repository")
async def test_get_email_settings_empty(
    mock_repo: MagicMock, async_client: AsyncClient
) -> None:
    """Returns 404 if email settings have not been configured."""
    mock_repo.get_singleton = AsyncMock(return_value=None)

    response = await async_client.get("/api/v1/settings/email")
    assert response.status_code == 404
    assert "configured" in response.json()["detail"]


@pytest.mark.anyio
@patch("app.api.v1.endpoints.settings.email_settings_repository")
async def test_get_email_settings_success(
    mock_repo: MagicMock, async_client: AsyncClient
) -> None:
    """Returns the email settings with password masked/omitted."""
    mock_settings = EmailSettings(
        id=1,
        provider="gmail",
        smtp_host="smtp.gmail.com",
        smtp_port=587,
        smtp_username="test@gmail.com",
        smtp_password_encrypted="encrypted-stuff",
        from_name="Test Sender",
        from_email="test@gmail.com",
        reply_to_email="reply@gmail.com",
        is_active=True,
    )
    mock_repo.get_singleton = AsyncMock(return_value=mock_settings)

    response = await async_client.get("/api/v1/settings/email")
    assert response.status_code == 200
    data = response.json()
    assert data["provider"] == "gmail"
    assert data["smtp_host"] == "smtp.gmail.com"
    assert data["smtp_username"] == "test@gmail.com"
    assert data["smtp_password_configured"] is True
    assert "smtp_password" not in data
    assert "smtp_password_encrypted" not in data


@pytest.mark.anyio
@patch("app.api.v1.endpoints.settings.email_settings_repository")
async def test_patch_email_settings(
    mock_repo: MagicMock, async_client: AsyncClient
) -> None:
    """Verifies patching configuration saves successfully with password encrypted."""
    mock_settings = EmailSettings(
        id=1,
        provider="gmail",
        smtp_host="smtp.gmail.com",
        smtp_port=587,
        smtp_username="test@gmail.com",
        smtp_password_encrypted="new-encrypted-stuff",
        from_name="Test Sender",
        from_email="test@gmail.com",
        reply_to_email="reply@gmail.com",
        is_active=True,
    )
    mock_repo.create_or_update = AsyncMock(return_value=mock_settings)

    payload = {
        "provider": "gmail",
        "smtp_host": "smtp.gmail.com",
        "smtp_port": 587,
        "smtp_username": "test@gmail.com",
        "smtp_password": "newpassword123",
        "from_name": "Test Sender",
        "from_email": "test@gmail.com",
    }
    response = await async_client.patch("/api/v1/settings/email", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["smtp_username"] == "test@gmail.com"
    assert data["smtp_password_configured"] is True


@pytest.mark.anyio
@patch("app.api.v1.endpoints.settings.email_delivery_service")
async def test_test_connection_endpoint(
    mock_service: MagicMock, async_client: AsyncClient
) -> None:
    """Checks that the connection test endpoint responds correctly."""
    mock_service.validate_connection = AsyncMock(return_value=True)

    response = await async_client.post("/api/v1/settings/email/test-connection")
    assert response.status_code == 200
    assert response.json()["success"] is True


@pytest.mark.anyio
@patch("app.services.email_delivery_service.GmailSMTPProvider")
@patch("app.services.email_delivery_service.email_settings_repository")
@patch("app.services.email_delivery_service.audit_log_repository")
async def test_send_message_success(
    mock_audit: MagicMock,
    mock_settings_repo: MagicMock,
    mock_provider_class: MagicMock,
    mock_db_session: AsyncMock,
) -> None:
    """Verifies send_message updates message status to 'sent' and Lead to 'CONTACTED' on success."""
    # 1. Setup mock models
    mock_lead = Lead(
        id=42,
        name="John Doe Catering",
        email="john@doe.com",
        status="QUALIFIED",
    )
    mock_message = LeadOutreachMessage(
        id=99,
        lead_id=42,
        campaign_id=1,
        message_type="cold_outreach",
        subject="Hello!",
        body="Body of email",
        cta="Click here",
        status="approved",
    )
    mock_settings = EmailSettings(
        id=1,
        provider="gmail",
        smtp_host="smtp.gmail.com",
        smtp_port=587,
        smtp_username="sender@gmail.com",
        smtp_password_encrypted=encrypt_password("smtp-pass", app_settings.SECRET_KEY),
        from_name="Catering Sender",
        from_email="sender@gmail.com",
        is_active=True,
    )

    # 2. Mock DB queries
    mock_settings_repo.get_singleton = AsyncMock(return_value=mock_settings)
    mock_audit.log_action = AsyncMock()

    # Mock db.execute to return the message on query
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = mock_message
    mock_db_session.execute = AsyncMock(return_value=mock_result)
    
    # Mock db.get to return the lead
    mock_db_session.get = AsyncMock(return_value=mock_lead)

    # Mock provider sending
    mock_provider_instance = MagicMock()
    mock_provider_instance.send_email = AsyncMock(return_value="gmail-ref-id-12345")
    mock_provider_class.return_value = mock_provider_instance

    # 3. Invoke service send
    result = await email_delivery_service.send_message(mock_db_session, message_id=99, user_id=1)

    # 4. Assert updates
    assert result.status == "sent"
    assert result.delivery_reference == "gmail-ref-id-12345"
    assert result.delivery_provider == "gmail"
    assert result.sent_at is not None
    assert mock_lead.status == "CONTACTED"

    mock_db_session.commit.assert_called_once()
    mock_audit.log_action.assert_called_with(
        mock_db_session,
        action="send_email_success",
        user_id=1,
        entity_id="99",
    )


@pytest.mark.anyio
@patch("app.services.email_delivery_service.GmailSMTPProvider")
@patch("app.services.email_delivery_service.email_settings_repository")
@patch("app.services.email_delivery_service.audit_log_repository")
async def test_send_message_failure(
    mock_audit: MagicMock,
    mock_settings_repo: MagicMock,
    mock_provider_class: MagicMock,
    mock_db_session: AsyncMock,
) -> None:
    """Verifies failing delivery changes status to 'failed' and saves failure reason."""
    mock_lead = Lead(id=42, name="John Doe Catering", email="john@doe.com", status="QUALIFIED")
    mock_message = LeadOutreachMessage(
        id=99,
        lead_id=42,
        campaign_id=1,
        message_type="cold_outreach",
        subject="Hello!",
        body="Body of email",
        cta="Click here",
        status="approved",
    )
    mock_settings = EmailSettings(
        id=1,
        provider="gmail",
        smtp_host="smtp.gmail.com",
        smtp_port=587,
        smtp_username="sender@gmail.com",
        smtp_password_encrypted=encrypt_password("smtp-pass", app_settings.SECRET_KEY),
        from_name="Catering Sender",
        from_email="sender@gmail.com",
        is_active=True,
    )

    mock_settings_repo.get_singleton = AsyncMock(return_value=mock_settings)
    mock_audit.log_action = AsyncMock()

    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = mock_message
    mock_db_session.execute = AsyncMock(return_value=mock_result)
    mock_db_session.get = AsyncMock(return_value=mock_lead)

    mock_provider_instance = MagicMock()
    mock_provider_instance.send_email = AsyncMock(side_repr=RuntimeError("SMTP Timeout"))
    mock_provider_instance.send_email.side_effect = RuntimeError("SMTP Timeout")
    mock_provider_class.return_value = mock_provider_instance

    with pytest.raises(RuntimeError, match="SMTP Timeout"):
        await email_delivery_service.send_message(mock_db_session, message_id=99, user_id=1)

    assert mock_message.status == "failed"
    assert "SMTP Timeout" in mock_message.failure_reason
    assert mock_lead.status == "QUALIFIED"  # Status remains qualified on failure


@pytest.mark.anyio
@patch("app.api.v1.endpoints.outreach_messages.email_delivery_service")
async def test_bulk_send_endpoint(
    mock_service: MagicMock, async_client: AsyncClient
) -> None:
    """Tests the bulk send API endpoint redirects to service and returns correct payload."""
    mock_service.bulk_send = AsyncMock(
        return_value={
            "success_count": 2,
            "failure_count": 1,
            "failures": [{"message_id": 3, "error": "SMTP Error"}],
        }
    )

    payload = {"message_ids": [1, 2, 3]}
    response = await async_client.post("/api/v1/outreach-messages/bulk-send", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success_count"] == 2
    assert data["failure_count"] == 1
    assert len(data["failures"]) == 1
    assert data["failures"][0]["message_id"] == 3
