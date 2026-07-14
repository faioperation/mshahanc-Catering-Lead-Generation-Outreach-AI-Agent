from abc import ABC, abstractmethod
from typing import Optional


class EmailProvider(ABC):
    """
    Abstract interface for email delivery providers.
    Allows changing the backend implementation (Gmail, Resend, SendGrid, etc.)
    without changing business logic.
    """

    @abstractmethod
    async def send_email(
        self,
        to_email: str,
        subject: str,
        body: str,
        from_name: str,
        from_email: str,
        reply_to: Optional[str] = None,
    ) -> str:
        """
        Sends an email and returns a delivery reference/message ID.
        Raises an exception on failure.
        """
        pass

    @abstractmethod
    async def validate_connection(self) -> bool:
        """
        Validates connection credentials to the email service.
        Returns True if successful, raises an exception or returns False otherwise.
        """
        pass
