import asyncio
import logging
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
import app.db.base
from app.services.email_delivery_service import email_delivery_service
from app.models.lead_outreach_message import LeadOutreachMessage

# Set up logging to stdout
logging.basicConfig(level=logging.INFO)

async def test_send():
    async with AsyncSessionLocal() as db:
        # Check message 14 status
        msg = await db.get(LeadOutreachMessage, 14)
        if not msg:
            print("Message ID 14 not found.")
            return
            
        print(f"Before send: Message ID: {msg.id}, Status: {msg.status}")
        
        try:
            print("Attempting to send message 14 via SMTP...")
            result = await email_delivery_service.send_message(db, message_id=14, user_id=1)
            print(f"Success! Message ID: {result.id}, Status: {result.status}, Sent At: {result.sent_at}")
        except Exception as e:
            print(f"Failed to send email: {e}")
            # Retrieve updated message from DB to see failure reason
            await db.rollback()
            
    async with AsyncSessionLocal() as db:
        msg_after = await db.get(LeadOutreachMessage, 14)
        print(f"After attempt: Message ID: {msg_after.id}, Status: {msg_after.status}")
        print(f"Failure reason stored: {msg_after.failure_reason}")

if __name__ == "__main__":
    asyncio.run(test_send())
