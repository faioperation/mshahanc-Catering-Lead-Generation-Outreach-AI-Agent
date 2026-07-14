import logging
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.exceptions import EntityNotFoundError
from app.db.session import get_db_session
from app.schemas.campaign import CampaignCreate, CampaignResponse, CampaignUpdate
from app.schemas.lead import LeadResponse
from app.schemas.campaign_assignment import CampaignAssignmentCreate, CampaignAssignmentResponse, CampaignAssignmentResultResponse
from app.services.campaign_service import campaign_service
from app.services.campaign_assignment_service import campaign_assignment_service
from app.services.outreach_message_generation_service import outreach_message_generation_service
from app.services.lead_service import lead_service

router = APIRouter()
logger = logging.getLogger("app.api.campaigns")


@router.post(
    "",
    response_model=CampaignResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create Campaign",
    description="Creates a new outreach campaign.",
)
async def create_campaign(
    payload: CampaignCreate,
    db: AsyncSession = Depends(get_db_session),
) -> CampaignResponse:
    campaign = await campaign_service.create_campaign(db, obj_in=payload.model_dump())
    logger.info("Campaign '%s' created (id=%d)", campaign.name, campaign.id)
    return campaign


@router.get(
    "",
    response_model=List[CampaignResponse],
    status_code=status.HTTP_200_OK,
    summary="List Campaigns",
    description="Returns all campaigns, optionally filtered by status.",
)
async def list_campaigns(
    status: Optional[str] = Query(None, description="Filter by campaign status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: AsyncSession = Depends(get_db_session),
) -> List[CampaignResponse]:
    if status:
        return await campaign_service.get_by_status(db, status=status, skip=skip, limit=limit)
    return await campaign_service.get_all(db, skip=skip, limit=limit)


@router.get(
    "/{campaign_id}",
    response_model=CampaignResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Campaign",
    description="Retrieves a single campaign by its primary key ID.",
)
async def get_campaign(
    campaign_id: int,
    db: AsyncSession = Depends(get_db_session),
) -> CampaignResponse:
    campaign = await campaign_service.get_by_id(db, campaign_id)
    if not campaign:
        raise EntityNotFoundError("Campaign", campaign_id)
    return campaign


@router.patch(
    "/{campaign_id}",
    response_model=CampaignResponse,
    status_code=status.HTTP_200_OK,
    summary="Update Campaign",
    description="Partially updates an existing campaign.",
)
async def update_campaign(
    campaign_id: int,
    payload: CampaignUpdate,
    db: AsyncSession = Depends(get_db_session),
) -> CampaignResponse:
    campaign = await campaign_service.get_by_id(db, campaign_id)
    if not campaign:
        raise EntityNotFoundError("Campaign", campaign_id)
    updated = await campaign_service.update_campaign(
        db, db_obj=campaign, obj_in=payload.model_dump(exclude_unset=True)
    )
    return updated


@router.delete(
    "/{campaign_id}",
    response_model=CampaignResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete Campaign",
    description="Deletes a campaign and all associated messages (cascade).",
)
async def delete_campaign(
    campaign_id: int,
    db: AsyncSession = Depends(get_db_session),
) -> CampaignResponse:
    campaign = await campaign_service.get_by_id(db, campaign_id)
    if not campaign:
        raise EntityNotFoundError("Campaign", campaign_id)
    deleted = await campaign_service.repository.remove(db, id=campaign_id)
    logger.info("Campaign %d deleted.", campaign_id)
    return deleted


@router.post(
    "/{campaign_id}/assign-leads",
    response_model=CampaignAssignmentResultResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Assign Leads to Campaign",
    description="Assigns multiple leads to a campaign.",
)
async def assign_leads(
    campaign_id: int,
    payload: CampaignAssignmentCreate,
    db: AsyncSession = Depends(get_db_session),
) -> CampaignAssignmentResultResponse:
    assignments = await campaign_assignment_service.assign_leads(
        db, campaign_id=campaign_id, lead_ids=payload.lead_ids
    )

    # Calculate already assigned count (total requested - newly assigned)
    already_assigned_count = len(payload.lead_ids) - len(assignments)

    leads_assigned = len(assignments)
    messages_generated = 0
    messages_skipped = already_assigned_count

    campaign = await campaign_service.get_by_id(db, campaign_id)
    if campaign and assignments:
        for assignment in assignments:
            lead = await lead_service.get_by_id(db, assignment.lead_id)
            if lead:
                try:
                    _, was_generated = await outreach_message_generation_service.generate(
                        db, lead=lead, campaign=campaign, message_type="cold_outreach"
                    )
                    if was_generated:
                        messages_generated += 1
                    else:
                        messages_skipped += 1
                except Exception as e:
                    logger.error(f"Failed to generate outreach message for lead {lead.id}: {e}")

    return CampaignAssignmentResultResponse(
        leads_assigned=leads_assigned,
        messages_generated=messages_generated,
        messages_skipped=messages_skipped,
    )


@router.get(
    "/{campaign_id}/leads",
    response_model=List[LeadResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Assigned Leads",
    description="Retrieves the list of leads assigned to this campaign.",
)
async def get_campaign_leads(
    campaign_id: int,
    db: AsyncSession = Depends(get_db_session),
) -> List[LeadResponse]:
    return await campaign_assignment_service.get_campaign_leads(db, campaign_id=campaign_id)


@router.delete(
    "/{campaign_id}/leads/{lead_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove Lead from Campaign",
    description="Unassigns a specific lead from a campaign.",
)
async def remove_campaign_lead(
    campaign_id: int,
    lead_id: int,
    db: AsyncSession = Depends(get_db_session),
):
    await campaign_assignment_service.remove_lead(db, campaign_id=campaign_id, lead_id=lead_id)
    return None
