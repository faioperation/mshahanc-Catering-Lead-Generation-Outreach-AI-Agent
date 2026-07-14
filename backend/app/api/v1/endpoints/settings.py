import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_user
from app.core.config import settings as app_settings
from app.core.cryptography import encrypt_password
from app.db.session import get_db_session
from app.models.user import User
from app.repositories.email_settings_repository import email_settings_repository
from app.repositories.audit_log_repository import audit_log_repository
from app.schemas.settings import (
    EmailSettingsResponse,
    EmailSettingsUpdate,
    TestConnectionResponse,
)
from app.services.email_delivery_service import email_delivery_service

router = APIRouter()
logger = logging.getLogger("app.api.settings")


@router.get(
    "/email",
    response_model=EmailSettingsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Email Settings",
    description="Returns the active global SMTP email delivery settings. SMTP password is omitted/masked.",
)
async def get_email_settings(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> EmailSettingsResponse:
    record = await email_settings_repository.get_singleton(db)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Email settings have not been configured yet.",
        )
    return EmailSettingsResponse(
        provider=record.provider,
        smtp_host=record.smtp_host,
        smtp_port=record.smtp_port,
        smtp_username=record.smtp_username,
        from_name=record.from_name,
        from_email=record.from_email,
        reply_to_email=record.reply_to_email,
        is_active=record.is_active,
        id=record.id,
        smtp_password_configured=bool(record.smtp_password_encrypted),
    )


@router.patch(
    "/email",
    response_model=EmailSettingsResponse,
    status_code=status.HTTP_200_OK,
    summary="Update Email Settings",
    description="Updates the global email delivery settings. Encrypts password if updated.",
)
async def update_email_settings(
    payload: EmailSettingsUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> EmailSettingsResponse:
    update_data = payload.model_dump(exclude_unset=True)

    # Handle password encryption
    if "smtp_password" in update_data:
        password = update_data.pop("smtp_password")
        if password and password != "********":
            try:
                update_data["smtp_password_encrypted"] = encrypt_password(
                    password, app_settings.SECRET_KEY
                )
            except Exception as encrypt_err:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Failed to encrypt password: {str(encrypt_err)}",
                ) from encrypt_err

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No fields provided for update. Provide at least one valid field to patch.",
        )

    record = await email_settings_repository.create_or_update(db, obj_in=update_data)
    logger.info("Email settings updated by User ID %d (Settings ID=%d).", current_user.id, record.id)

    await audit_log_repository.log_action(
        db,
        action="update_email_settings",
        user_id=current_user.id,
        entity_id=str(record.id),
    )

    return EmailSettingsResponse(
        provider=record.provider,
        smtp_host=record.smtp_host,
        smtp_port=record.smtp_port,
        smtp_username=record.smtp_username,
        from_name=record.from_name,
        from_email=record.from_email,
        reply_to_email=record.reply_to_email,
        is_active=record.is_active,
        id=record.id,
        smtp_password_configured=bool(record.smtp_password_encrypted),
    )


@router.post(
    "/email/test-connection",
    response_model=TestConnectionResponse,
    status_code=status.HTTP_200_OK,
    summary="Test SMTP Connection",
    description="Tests the connection to SMTP server using the currently saved configuration.",
)
async def test_email_connection(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> TestConnectionResponse:
    try:
        success = await email_delivery_service.validate_connection(db, user_id=current_user.id)
        if success:
            return TestConnectionResponse(
                success=True, message="SMTP Connection validation succeeded."
            )
        return TestConnectionResponse(
            success=False, message="SMTP Connection validation returned False."
        )
    except Exception as e:
        logger.error("SMTP connection test error: %s", str(e))
        return TestConnectionResponse(success=False, message=str(e))
