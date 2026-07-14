from typing import Optional
from sqlalchemy import String, Boolean, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base

class User(Base):
    """
    SQLAlchemy Model representing a User/Administrator who can access the dashboard.
    Supports JWT-based password authentication.
    """
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    hashed_refresh_token: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
