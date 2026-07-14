import asyncio
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional
from app.services.email_providers.base import EmailProvider


class GmailSMTPProvider(EmailProvider):
    """
    Gmail SMTP implementation of EmailProvider.
    Uses Python's built-in smtplib running inside an async thread pool.
    """

    def __init__(self, host: str, port: int, username: str, password_decrypted: str):
        self.host = host
        self.port = port
        self.username = username
        self.password = password_decrypted

    def _sync_validate(self) -> bool:
        server = None
        try:
            if self.port == 465:
                server = smtplib.SMTP_SSL(self.host, self.port, timeout=10)
            else:
                server = smtplib.SMTP(self.host, self.port, timeout=10)
                server.ehlo()
                if server.has_extn("STARTTLS"):
                    server.starttls()
                    server.ehlo()
            server.login(self.username, self.password)
            server.quit()
            return True
        except Exception as e:
            if server:
                try:
                    server.close()
                except Exception:
                    pass
            raise RuntimeError(f"SMTP connection validation failed: {str(e)}") from e

    def _sync_send(
        self,
        to_email: str,
        subject: str,
        body: str,
        from_name: str,
        from_email: str,
        reply_to: Optional[str] = None,
    ) -> str:
        server = None
        try:
            msg = MIMEMultipart()
            msg["From"] = f"{from_name} <{from_email}>"
            msg["To"] = to_email
            msg["Subject"] = subject
            if reply_to:
                msg["Reply-To"] = reply_to

            # Simple HTML detection heuristic
            is_html = any(
                tag in body.lower() for tag in ["<html", "<p", "<br", "</div>", "</span>"]
            )
            subtype = "html" if is_html else "plain"
            msg.attach(MIMEText(body, subtype, "utf-8"))

            if self.port == 465:
                server = smtplib.SMTP_SSL(self.host, self.port, timeout=15)
            else:
                server = smtplib.SMTP(self.host, self.port, timeout=15)
                server.ehlo()
                if server.has_extn("STARTTLS"):
                    server.starttls()
                    server.ehlo()

            server.login(self.username, self.password)
            server.send_message(msg)

            # Generate or use an identifier for reference
            message_id = msg.get("Message-ID")
            if not message_id:
                message_id = f"gmail-smtp-{hash(body)}"
            
            server.quit()
            return message_id
        except Exception as e:
            if server:
                try:
                    server.close()
                except Exception:
                    pass
            raise RuntimeError(f"SMTP send failed: {str(e)}") from e

    async def validate_connection(self) -> bool:
        return await asyncio.to_thread(self._sync_validate)

    async def send_email(
        self,
        to_email: str,
        subject: str,
        body: str,
        from_name: str,
        from_email: str,
        reply_to: Optional[str] = None,
    ) -> str:
        return await asyncio.to_thread(
            self._sync_send,
            to_email,
            subject,
            body,
            from_name,
            from_email,
            reply_to,
        )
