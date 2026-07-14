import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from httpx import AsyncClient
from app.models.lead_campaign_assignment import LeadCampaignAssignment
from app.models.campaign import Campaign
from app.models.lead import Lead

@pytest.mark.anyio
@patch("app.api.v1.endpoints.campaigns.campaign_assignment_service")
@patch("app.api.v1.endpoints.campaigns.campaign_service")
@patch("app.api.v1.endpoints.campaigns.lead_service")
@patch("app.api.v1.endpoints.campaigns.outreach_message_generation_service")
async def test_assign_leads_workflow(
    mock_outreach_gen: MagicMock,
    mock_lead_service: MagicMock,
    mock_campaign_service: MagicMock,
    mock_assignment_service: MagicMock,
    async_client: AsyncClient,
) -> None:
    # 1. Setup mocks
    # Newly assigned: lead 1. Already assigned: lead 2.
    mock_assignment_service.assign_leads = AsyncMock(
        return_value=[
            LeadCampaignAssignment(id=101, campaign_id=1, lead_id=1)
        ]
    )
    
    mock_campaign_service.get_by_id = AsyncMock(
        return_value=Campaign(id=1, name="Campaign 1", campaign_type="cold_outreach", target_business_type="Law offices", offer="Free Tasting")
    )
    
    mock_lead_service.get_by_id = AsyncMock(
        return_value=Lead(id=1, name="Lead 1", business_type="Law offices")
    )
    
    # generate returns (message, was_generated)
    mock_outreach_gen.generate = AsyncMock(return_value=(MagicMock(), True))
    
    # 2. Call assign endpoint
    # We pass lead_ids = [1, 2]. One is newly assigned, one is already assigned (mock_assignment_service returns only [1]).
    payload = {"lead_ids": [1, 2]}
    response = await async_client.post("/api/v1/campaigns/1/assign-leads", json=payload)
    
    assert response.status_code == 201
    data = response.json()
    assert data["leads_assigned"] == 1
    assert data["messages_generated"] == 1
    assert data["messages_skipped"] == 1  # 2 - 1 = 1 skipped because already assigned
    
    mock_outreach_gen.generate.assert_called_once()
