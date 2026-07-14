import logging
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.exceptions import EntityNotFoundError
from app.db.session import get_db_session
from app.models.enums import LeadStatus
from app.schemas.lead import LeadDiscoverRequest, LeadResponse, LeadUpdate, LeadQualifyResponse
from app.services.lead_service import lead_service

router = APIRouter()
logger = logging.getLogger("app.api.leads")

# Global in-memory job store
DISCOVERY_JOBS = {}

async def run_discovery_task(
    job_id: str,
    location: Optional[str],
    radius_miles: Optional[float],
    category: Optional[str],
):
    from app.db.session import AsyncSessionLocal
    try:
        async with AsyncSessionLocal() as db:
            summary = await lead_service.discover_and_ingest_leads(
                db,
                location=location,
                radius_miles=radius_miles,
                category=category,
            )
            DISCOVERY_JOBS[job_id] = {
                "job_id": job_id,
                "status": "completed",
                "result": summary,
                "error": None,
            }
    except Exception as e:
        logger.error(f"Discovery job {job_id} failed: {e}", exc_info=True)
        DISCOVERY_JOBS[job_id] = {
            "job_id": job_id,
            "status": "failed",
            "result": None,
            "error": str(e),
        }

@router.post(
    "/discover",
    status_code=status.HTTP_202_ACCEPTED,
    summary="Trigger Lead Discovery & Ingestion",
    description="Invokes the Apify search engine to find and ingest leads in the background."
)
async def discover_leads(
    background_tasks: BackgroundTasks,
    payload: Optional[LeadDiscoverRequest] = None,
) -> dict:
    body = payload or LeadDiscoverRequest()
    job_id = f"job-{uuid.uuid4()}"
    
    DISCOVERY_JOBS[job_id] = {
        "job_id": job_id,
        "status": "processing",
        "result": None,
        "error": None
    }
    
    background_tasks.add_task(
        run_discovery_task,
        job_id,
        body.location,
        body.radius_miles,
        body.category
    )
    
    return {"job_id": job_id, "status": "processing"}

@router.get(
    "/discover/{job_id}",
    status_code=status.HTTP_200_OK,
    summary="Get Lead Discovery Job Status",
    description="Retrieves the current status and results of a lead discovery background job."
)
async def get_discovery_job_status(job_id: str) -> dict:
    if job_id not in DISCOVERY_JOBS:
        raise EntityNotFoundError("DiscoveryJob", job_id)
    return DISCOVERY_JOBS[job_id]


@router.post(
    "/qualify",
    response_model=LeadQualifyResponse,
    status_code=status.HTTP_200_OK,
    summary="Run Lead Qualification Pipeline",
    description=(
        "Processes all DISCOVERED leads through the cleanup and scoring pipeline. "
        "Updates each lead's unified status to QUALIFIED, REVIEW_REQUIRED, or REJECTED."
    )
)
async def qualify_leads(db: AsyncSession = Depends(get_db_session)) -> dict:
    from app.services.lead_cleanup_service import lead_cleanup_service
    from app.services.lead_qualification_service import lead_qualification_service

    unprocessed = await lead_service.repository.get_unprocessed_leads(db)

    processed_count = 0
    qualified_count = 0
    rejected_count = 0
    review_required_count = 0

    for lead in unprocessed:
        cleanup_data = lead_cleanup_service.clean_lead(lead)
        score, reason, lead_status = lead_qualification_service.qualify_lead(lead, cleanup_data)

        update_data = {
            # Contact normalisation
            "cleaned_email": cleanup_data.get("cleaned_email"),
            "cleaned_website": cleanup_data.get("cleaned_website"),
            "cleaned_phone": cleanup_data.get("cleaned_phone"),
            # Scoring
            "lead_score": score,
            "qualification_reason": reason,
            # Unified lifecycle status
            "status": lead_status.value,
            # Backward-compat fields (soft-deprecated)
            "is_qualified": lead_status == LeadStatus.QUALIFIED,
            "review_status": lead_status.value,
        }

        await lead_service.repository.update(db, db_obj=lead, obj_in=update_data)
        processed_count += 1

        if lead_status == LeadStatus.QUALIFIED:
            qualified_count += 1
        elif lead_status == LeadStatus.REJECTED:
            rejected_count += 1
        elif lead_status == LeadStatus.REVIEW_REQUIRED:
            review_required_count += 1

    logger.info(
        "Qualification run: %d processed, %d qualified, %d review, %d rejected",
        processed_count, qualified_count, review_required_count, rejected_count,
    )

    return {
        "processed": processed_count,
        "qualified": qualified_count,
        "rejected": rejected_count,
        "review_required": review_required_count,
    }


@router.get(
    "/qualified",
    response_model=List[LeadResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Qualified Leads",
    description="Returns all leads with status=QUALIFIED, ready for outreach.",
)
async def get_qualified_leads(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db_session)
) -> List[LeadResponse]:
    return await lead_service.repository.get_by_status(
        db, status=LeadStatus.QUALIFIED, skip=skip, limit=limit
    )


@router.get(
    "/rejected",
    response_model=List[LeadResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Rejected Leads",
    description="Returns all leads with status=REJECTED (low quality data or failed cleanup).",
)
async def get_rejected_leads(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db_session)
) -> List[LeadResponse]:
    return await lead_service.repository.get_by_status(
        db, status=LeadStatus.REJECTED, skip=skip, limit=limit
    )


@router.get(
    "/review",
    response_model=List[LeadResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Leads Needing Review",
    description="Returns leads with status=REVIEW_REQUIRED (borderline score, needs human judgement).",
)
async def get_review_leads(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db_session)
) -> List[LeadResponse]:
    return await lead_service.repository.get_by_status(
        db, status=LeadStatus.REVIEW_REQUIRED, skip=skip, limit=limit
    )


@router.get(
    "",
    response_model=List[LeadResponse],
    status_code=status.HTTP_200_OK,
    summary="List Paginated Leads",
    description="Retrieves paginated leads, optionally filtered by status or business type.",
)
async def list_leads(
    status: Optional[str] = Query(None, description="Filter by LeadStatus value"),
    business_type: Optional[str] = Query(None, description="Filter by business type"),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db_session)
) -> List[LeadResponse]:
    if status:
        leads = await lead_service.repository.get_by_status(db, status=status, skip=skip, limit=limit)
    elif business_type:
        leads = await lead_service.repository.get_by_business_type(db, business_type=business_type, skip=skip, limit=limit)
    else:
        leads = await lead_service.get_all(db, skip=skip, limit=limit)
    return leads


@router.get(
    "/{lead_id}",
    response_model=LeadResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve Lead Details",
)
async def get_lead(
    lead_id: int,
    db: AsyncSession = Depends(get_db_session)
) -> LeadResponse:
    lead = await lead_service.get_by_id(db, lead_id)
    if not lead:
        raise EntityNotFoundError("Lead", lead_id)
    return lead


@router.patch(
    "/{lead_id}",
    response_model=LeadResponse,
    status_code=status.HTTP_200_OK,
    summary="Update Lead Parameters",
)
async def update_lead(
    lead_id: int,
    payload: LeadUpdate,
    db: AsyncSession = Depends(get_db_session)
) -> LeadResponse:
    db_lead = await lead_service.get_by_id(db, lead_id)
    if not db_lead:
        raise EntityNotFoundError("Lead", lead_id)
    updated = await lead_service.repository.update(db, db_obj=db_lead, obj_in=payload)
    return updated


@router.delete(
    "/{lead_id}",
    response_model=LeadResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete Lead Record",
)
async def delete_lead(
    lead_id: int,
    db: AsyncSession = Depends(get_db_session)
) -> LeadResponse:
    db_lead = await lead_service.get_by_id(db, lead_id)
    if not db_lead:
        raise EntityNotFoundError("Lead", lead_id)
    deleted = await lead_service.repository.remove(db, id=lead_id)
    return deleted
