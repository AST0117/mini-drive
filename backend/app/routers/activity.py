from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.activity import Activity
from app.utils.auth import get_current_user

router = APIRouter(prefix="/activity", tags=["activity"])

@router.get("/")
def get_activity(limit: int = 50, db: Session = Depends(get_db),
                 current_user=Depends(get_current_user)):
    logs = db.query(Activity).filter(
        Activity.user_id == current_user.id
    ).order_by(Activity.created_at.desc()).limit(limit).all()
    return logs
