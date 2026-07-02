# app/routers/share.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.file import File

router = APIRouter(prefix="/share", tags=["share"])

@router.get("/{token}")
def access_shared_file(token: str, db: Session = Depends(get_db)):
    f = db.query(File).filter(File.share_token == token, File.is_shared == True).first()
    if not f:
        raise HTTPException(404, "Shared file not found or link expired")
    return {"id": f.id, "name": f.name, "content_type": f.content_type, "size": f.size}