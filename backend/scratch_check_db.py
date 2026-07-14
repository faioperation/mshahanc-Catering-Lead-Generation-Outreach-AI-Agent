import asyncio
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
import app.db.base  # Load all models for registry mapping
from app.models.email_settings import EmailSettings
from app.models.lead_outreach_message import LeadOutreachMessage
from app.models.audit_log import AuditLog
from app.core.config import settings
from app.core.cryptography import decrypt_password

async def check_db():
    async with AsyncSessionLocal() as db:
        # Check settings
        settings_stmt = select(EmailSettings)
        settings_res = await db.execute(settings_stmt)
        email_settings = settings_res.scalars().all()
        
        print("--- EMAIL SETTINGS ---")
        for s in email_settings:
            decrypted_pass = "[Failed to Decrypt]"
            try:
                decrypted_pass = decrypt_password(s.smtp_password_encrypted, settings.SECRET_KEY)
            except Exception as e:
                decrypted_pass = f"Decryption Error: {e}"
            print(f"ID: {s.id}, Provider: {s.provider}, Active: {s.is_active}")
            print(f"Host: {s.smtp_host}:{s.smtp_port}, User: {s.smtp_username}")
            print(f"Password Decrypted: {decrypted_pass}")
            print(f"From Name: {s.from_name}, From Email: {s.from_email}, Reply To: {s.reply_to_email}")
            print("-" * 30)

        # Check messages
        msg_stmt = select(LeadOutreachMessage).order_by(LeadOutreachMessage.id.desc()).limit(10)
        msg_res = await db.execute(msg_stmt)
        messages = msg_res.scalars().all()
        
        print("\n--- RECENT OUTREACH MESSAGES ---")
        for m in messages:
            print(f"ID: {m.id}, Lead ID: {m.lead_id}, Status: {m.status}")
            print(f"Subject: {m.subject}")
            print(f"Sent At: {m.sent_at}, Provider: {m.delivery_provider}, Ref: {m.delivery_reference}")
            print(f"Failure Reason: {m.failure_reason}")
            print("-" * 30)

        # Check audit logs
        audit_stmt = select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(10)
        audit_res = await db.execute(audit_stmt)
        audit_logs = audit_res.scalars().all()
        
        print("\n--- RECENT AUDIT LOGS ---")
        for a in audit_logs:
            print(f"Time: {a.timestamp}, User ID: {a.user_id}, Action: {a.action}, Entity ID: {a.entity_id}")
            print("-" * 30)

if __name__ == "__main__":
    asyncio.run(check_db())
