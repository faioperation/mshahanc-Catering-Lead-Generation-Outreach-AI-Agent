import asyncio
from sqlalchemy import select
from app.db.session import AsyncSessionLocal
import app.db.base
from app.models.email_settings import EmailSettings
from app.core.config import settings
from app.core.cryptography import decrypt_password, encrypt_password
from app.repositories.email_settings_repository import email_settings_repository

async def test_update():
    async with AsyncSessionLocal() as db:
        # Fetch current record
        record = await email_settings_repository.get_singleton(db)
        if not record:
            print("No email settings found.")
            return
            
        print(f"Current password encrypted: {record.smtp_password_encrypted}")
        
        # Test encryption/decryption locally
        new_password = "test-new-app-password-123"
        encrypted = encrypt_password(new_password, settings.SECRET_KEY)
        decrypted = decrypt_password(encrypted, settings.SECRET_KEY)
        print(f"Local test encrypt/decrypt: {decrypted == new_password}")
        
        # Perform repo update
        update_data = {
            "smtp_password_encrypted": encrypted
        }
        await email_settings_repository.create_or_update(db, obj_in=update_data)
        
        # Reload and check
        await db.commit()
        
    # Re-open session to check DB state
    async with AsyncSessionLocal() as db:
        record_after = await email_settings_repository.get_singleton(db)
        decrypted_after = decrypt_password(record_after.smtp_password_encrypted, settings.SECRET_KEY)
        print(f"After DB commit - password matches: {decrypted_after == new_password}")
        print(f"Stored Decrypted password: {decrypted_after}")

if __name__ == "__main__":
    asyncio.run(test_update())
