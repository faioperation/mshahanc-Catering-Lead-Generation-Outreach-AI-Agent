import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings as app_settings
from app.core.cryptography import decrypt_password
from app.models.lead import Lead
from app.models.lead_outreach_message import LeadOutreachMessage
from app.repositories.email_settings_repository import email_settings_repository
from app.repositories.audit_log_repository import audit_log_repository
from app.services.email_providers.gmail import GmailSMTPProvider

logger = logging.getLogger("app.services.email_delivery_service")


class EmailDeliveryService:
    """
    Coordinates email settings, provider initialization, dispatch validation,
    draft sending, status transition management, and audit trail records.
    """

    async def validate_connection(self, db: AsyncSession, user_id: Optional[int] = None) -> bool:
        """
        Loads the active email configuration, decrypts the SMTP credentials, and
        validates the connection with the provider.
        """
        settings = await email_settings_repository.get_singleton(db)
        if not settings:
            raise ValueError("No email configuration found. Please save settings first.")
        if not settings.is_active:
            raise ValueError("Email settings are currently inactive.")

        try:
            password = decrypt_password(settings.smtp_password_encrypted, app_settings.SECRET_KEY)
        except Exception as decrypt_err:
            raise ValueError(f"Failed to decrypt stored SMTP password: {str(decrypt_err)}") from decrypt_err

        provider = GmailSMTPProvider(
            host=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_username,
            password_decrypted=password,
        )

        try:
            success = await provider.validate_connection()
            if success:
                await audit_log_repository.log_action(
                    db,
                    action="email_connection_test_success",
                    user_id=user_id,
                    entity_id=str(settings.id),
                )
                return True
            return False
        except Exception as e:
            await audit_log_repository.log_action(
                db,
                action="email_connection_test_failed",
                user_id=user_id,
                entity_id=str(settings.id),
            )
            raise e

    async def send_message(
        self, db: AsyncSession, message_id: int, user_id: Optional[int] = None
    ) -> LeadOutreachMessage:
        """
        Sends an approved draft lead outreach message.
        Updates message status to 'sent' or 'failed', transitions lead to 'CONTACTED',
        and logs the outcome in audit logs.
        """
        # 1. Fetch message and related lead
        message_query = select(LeadOutreachMessage).where(LeadOutreachMessage.id == message_id)
        message_result = await db.execute(message_query)
        message = message_result.scalar_one_or_none()

        if not message:
            raise ValueError("Outreach message not found.")

        if message.status not in ["approved", "failed"]:
            raise ValueError(f"Message status must be 'approved' or 'failed' to send. Current: '{message.status}'")

        lead = await db.get(Lead, message.lead_id)
        if not lead:
            raise ValueError("Lead associated with message not found.")
        if not lead.email:
            raise ValueError(f"Lead '{lead.name}' does not have an email address configured.")

        # 2. Retrieve active configuration
        settings = await email_settings_repository.get_singleton(db)
        if not settings or not settings.is_active:
            raise ValueError("No active email settings found. Please configure SMTP settings first.")

        # 3. Decrypt credentials and initialize provider
        try:
            password = decrypt_password(settings.smtp_password_encrypted, app_settings.SECRET_KEY)
        except Exception as decrypt_err:
            raise ValueError(f"Failed to decrypt stored SMTP password: {str(decrypt_err)}") from decrypt_err

        provider = GmailSMTPProvider(
            host=settings.smtp_host,
            port=settings.smtp_port,
            username=settings.smtp_username,
            password_decrypted=password,
        )

        # 4. Dispatch Email
        try:
            logger.info("Dispatching outreach message %d to %s", message.id, lead.email)
            ref = await provider.send_email(
                to_email=lead.email,
                subject=message.subject,
                body=message.body,
                from_name=settings.from_name,
                from_email=settings.from_email,
                reply_to=settings.reply_to_email,
            )

            # Update database state on success
            message.status = "sent"
            message.sent_at = datetime.now(timezone.utc)
            message.delivery_provider = settings.provider
            message.delivery_reference = ref
            message.failure_reason = None

            # Transition lead status
            lead.status = "CONTACTED"

            db.add(message)
            db.add(lead)
            await db.commit()
            await db.refresh(message)

            await audit_log_repository.log_action(
                db,
                action="send_email_success",
                user_id=user_id,
                entity_id=str(message.id),
            )
            return message

        except Exception as send_err:
            logger.error("Failed to send outreach message %d: %s", message.id, str(send_err))
            
            # Update database state on failure
            message.status = "failed"
            message.failure_reason = str(send_err)
            
            db.add(message)
            await db.commit()
            await db.refresh(message)

            await audit_log_repository.log_action(
                db,
                action="send_email_failed",
                user_id=user_id,
                entity_id=str(message.id),
            )
            raise send_err

    async def bulk_send(
        self, db: AsyncSession, message_ids: List[int], user_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Sends multiple email messages sequentially, capturing individual failures
        so the process does not abort on a single error.
        """
        # Check settings beforehand to fail-fast if no valid settings exist
        settings = await email_settings_repository.get_singleton(db)
        if not settings or not settings.is_active:
            raise ValueError("No active email settings found. Please configure SMTP settings first.")

        success_count = 0
        failure_count = 0
        failures = []

        for mid in message_ids:
            try:
                # Use sub-transactions or handle each message in its own commit block inside send_message
                await self.send_message(db, message_id=mid, user_id=user_id)
                success_count += 1
            except Exception as e:
                failure_count += 1
                failures.append({"message_id": mid, "error": str(e)})

        return {
            "success_count": success_count,
            "failure_count": failure_count,
            "failures": failures,
        }


email_delivery_service = EmailDeliveryService()
