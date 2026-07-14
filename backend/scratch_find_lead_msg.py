import asyncio
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
import app.db.base
from app.models.lead import Lead
from app.models.lead_outreach_message import LeadOutreachMessage
from app.models.audit_log import AuditLog

async def find_messages():
    async with AsyncSessionLocal() as db:
        # Find lead
        lead_stmt = select(Lead).where(Lead.email == "shahriar.betopia@gmail.com")
        lead_res = await db.execute(lead_stmt)
        leads = lead_res.scalars().all()
        
        if not leads:
            print("No lead found with email: shahriar.betopia@gmail.com")
            # Let's list any leads created recently
            all_leads_stmt = select(Lead).order_by(Lead.id.desc()).limit(5)
            all_leads_res = await db.execute(all_leads_stmt)
            for l in all_leads_res.scalars().all():
                print(f"Recent Lead ID: {l.id}, Name: {l.name}, Email: {l.email}, Status: {l.status}")
            return
            
        for l in leads:
            print(f"Found Lead - ID: {l.id}, Name: {l.name}, Email: {l.email}, Status: {l.status}")
            
            # Find messages for this lead
            msg_stmt = select(LeadOutreachMessage).where(LeadOutreachMessage.lead_id == l.id)
            msg_res = await db.execute(msg_stmt)
            messages = msg_res.scalars().all()
            
            print(f"Messages count for lead {l.id}: {len(messages)}")
            for m in messages:
                print(f"  Message ID: {m.id}, Status: {m.status}, Sent At: {m.sent_at}, Failure: {m.failure_reason}")
                print(f"  Subject: {m.subject}")
                print("-" * 20)
                
        # Also print recent logs
        print("\n--- RECENT AUDIT LOGS ---")
        audit_stmt = select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(10)
        audit_res = await db.execute(audit_stmt)
        for a in audit_res.scalars().all():
            print(f"Time: {a.timestamp}, Action: {a.action}, Entity ID: {a.entity_id}")
            
if __name__ == "__main__":
    asyncio.run(find_messages())
