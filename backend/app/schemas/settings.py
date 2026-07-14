from typing import Optional
from pydantic import BaseModel, Field


class EmailSettingsBase(BaseModel):
    """Shared fields for global SMTP email settings."""

    provider: str = Field("gmail", description="Email delivery provider (e.g. 'gmail')")
    smtp_host: str = Field(..., description="SMTP server hostname")
    smtp_port: int = Field(..., description="SMTP server port (e.g., 587 or 465)")
    smtp_username: str = Field(..., description="SMTP server login username/email")
    from_name: str = Field(..., description="Name that appears in the From header")
    from_email: str = Field(..., description="Email address that appears in the From header")
    reply_to_email: Optional[str] = Field(None, description="Optional Reply-To email address")
    is_active: bool = Field(True, description="Whether this email delivery config is active")


class EmailSettingsCreate(EmailSettingsBase):
    """Input schema for saving/setting email configuration initially."""

    smtp_password: str = Field(..., description="SMTP server login password")


class EmailSettingsUpdate(BaseModel):
    """Partial update schema for patching email settings."""

    provider: Optional[str] = Field(None)
    smtp_host: Optional[str] = Field(None)
    smtp_port: Optional[int] = Field(None)
    smtp_username: Optional[str] = Field(None)
    smtp_password: Optional[str] = Field(None, description="New SMTP password, leave blank or '********' to keep existing")
    from_name: Optional[str] = Field(None)
    from_email: Optional[str] = Field(None)
    reply_to_email: Optional[str] = Field(None)
    is_active: Optional[bool] = Field(None)


class EmailSettingsResponse(EmailSettingsBase):
    """Output schema for settings API responses."""

    id: int
    smtp_password_configured: bool = Field(False, description="Whether a password is saved in the database")

    model_config = {"from_attributes": True}


class TestConnectionResponse(BaseModel):
    """Output schema for connection validation tests."""

    success: bool
    message: str
