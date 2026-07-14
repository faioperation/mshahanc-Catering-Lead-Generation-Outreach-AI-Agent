from fastapi import APIRouter, Depends
from app.api.deps import get_current_user
from app.api.v1.endpoints import (
    health,
    leads,
    outreach_messages,
    campaigns,
    campaign_settings,
    stats,
    auth,
    settings,
)

api_router = APIRouter()

# Core system (Public)
api_router.include_router(health.router, prefix="/health", tags=["system"])

# Auth system (Endpoints verify tokens internally or are public)
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])

# Lead management (Protected)
api_router.include_router(
    leads.router,
    prefix="/leads",
    tags=["leads"],
    dependencies=[Depends(get_current_user)],
)

# Campaign management (Protected)
api_router.include_router(
    campaigns.router,
    prefix="/campaigns",
    tags=["campaigns"],
    dependencies=[Depends(get_current_user)],
)

# Platform settings (global singleton) (Protected)
api_router.include_router(
    campaign_settings.router,
    prefix="/campaign-settings",
    tags=["campaign-settings"],
    dependencies=[Depends(get_current_user)],
)

# Email/SMTP settings (Protected)
api_router.include_router(
    settings.router,
    prefix="/settings",
    tags=["settings"],
    dependencies=[Depends(get_current_user)],
)

# Outreach messages (email generation + workflow) (Protected)
api_router.include_router(
    outreach_messages.router,
    tags=["outreach"],
    dependencies=[Depends(get_current_user)],
)

# Analytics (Protected)
api_router.include_router(
    stats.router,
    prefix="/stats",
    tags=["analytics"],
    dependencies=[Depends(get_current_user)],
)
