import logging
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.lead import Lead
from app.models.campaign import Campaign
from app.models.lead_outreach_message import LeadOutreachMessage
from app.models.enums import MessageStatus
from app.repositories.outreach_message_repository import outreach_message_repository
from app.services.email_generation_service import email_generation_service
from app.services.platform_settings_service import platform_settings_service
from app.core.exceptions import CateringAppException

logger = logging.getLogger("app.services.outreach_message_generation_service")

class OutreachMessageGenerationService:
    """
    Service responsible for orchestrating AI outreach message generation,
    handling duplicate check prevention, and persisting generated outreach messages.
    """

    async def generate(
        self,
        db: AsyncSession,
        *,
        lead: Lead,
        campaign: Campaign,
        message_type: str = "cold_outreach"
    ) -> tuple[LeadOutreachMessage, bool]:
        """
        Generates and persists an outreach message for a lead and campaign, 
        ensuring duplicate prevention for lead_id + campaign_id.
        
        Returns:
            Tuple of (LeadOutreachMessage, was_generated_boolean)
        """
        # 1. Duplicate prevention check: lead_id + campaign_id
        # We query for any message belonging to this lead and campaign.
        existing_messages = await outreach_message_repository.get_filtered(
            db, lead_id=lead.id, campaign_id=campaign.id
        )
        if existing_messages:
            logger.info(
                f"Outreach message already exists for lead {lead.id} in campaign {campaign.id}. Skipping generation."
            )
            # Return existing message, was_generated=False
            return existing_messages[0], False

        # 2. Retrieve platform settings
        ps = await platform_settings_service.get_singleton(db)
        if not ps:
            raise CateringAppException(
                "Platform settings are not configured. "
                "Set them up via PATCH /api/v1/campaign-settings before generating emails.",
                status_code=400,
            )

        # 3. Call AI email generation service
        generated, model_name = await email_generation_service.generate(
            lead=lead,
            campaign=campaign,
            platform_settings=ps,
            message_type=message_type,
        )

        # 4. Save generated outreach message
        message_data = {
            "lead_id": lead.id,
            "campaign_id": campaign.id,
            "message_type": message_type,
            "subject": generated.subject,
            "body": generated.body,
            "cta": generated.cta,
            "generated_by": "openai",
            "model_name": model_name,
            "status": MessageStatus.GENERATED,
        }
        new_message = await outreach_message_repository.create(db, obj_in=message_data)
        logger.info(
            f"Successfully generated and persisted message {new_message.id} for lead {lead.id}"
        )
        return new_message, True

outreach_message_generation_service = OutreachMessageGenerationService()
