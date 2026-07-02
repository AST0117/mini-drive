from sqlalchemy.orm import Session
from app.models.activity import Activity
import uuid

def log_activity(db: Session, user_id, action: str,
                 file_name: str = None, file_id=None, detail: str = None):
    try:
        entry = Activity(
            user_id=user_id,
            action=action,
            file_name=file_name,
            file_id=file_id,
            detail=detail
        )
        db.add(entry)
        db.commit()
    except Exception:
        db.rollback()
