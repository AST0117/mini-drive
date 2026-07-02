from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.database import get_db
from app.models.share import FileShare, PermissionLevel
from app.models.file import File as FileModel, FileStatus
from app.models.user import User
from app.utils.auth import get_current_user
from app.services.activity import log_activity

router = APIRouter(prefix="/collab", tags=["collaboration"])

class ShareRequest(BaseModel):
    file_id: str
    email: str
    permission: str = "viewer"  # viewer | editor

class UpdatePermission(BaseModel):
    permission: str

@router.post("/share")
def share_with_user(req: ShareRequest, db: Session = Depends(get_db),
                    current_user=Depends(get_current_user)):
    # Verify file ownership
    file = db.query(FileModel).filter(
        FileModel.id == req.file_id,
        FileModel.owner_id == current_user.id
    ).first()
    if not file:
        raise HTTPException(404, "File not found or you don't own it")

    # Find target user
    target = db.query(User).filter(User.email == req.email).first()
    if not target:
        raise HTTPException(404, f"No user found with email: {req.email}")
    if target.id == current_user.id:
        raise HTTPException(400, "You can't share a file with yourself")

    # Check if already shared
    existing = db.query(FileShare).filter(
        FileShare.file_id == req.file_id,
        FileShare.shared_with_id == target.id
    ).first()
    if existing:
        existing.permission = req.permission
        db.commit()
        return {"message": f"Permission updated to {req.permission}"}

    share = FileShare(
        file_id=req.file_id,
        owner_id=current_user.id,
        shared_with_id=target.id,
        permission=req.permission
    )
    db.add(share)
    db.commit()
    log_activity(db, current_user.id, 'share', file_name=file.name, file_id=file.id, detail=f'Shared with {req.email} as {req.permission}')
    return {"message": f"File shared with {req.email} as {req.permission}"}

@router.get("/shared-with-me")
def shared_with_me(db: Session = Depends(get_db),
                   current_user=Depends(get_current_user)):
    shares = db.query(FileShare).filter(
        FileShare.shared_with_id == current_user.id
    ).all()

    result = []
    for share in shares:
        file = db.query(FileModel).filter(
            FileModel.id == share.file_id,
            FileModel.status == FileStatus.active
        ).first()
        if not file:
            continue
        owner = db.query(User).filter(User.id == share.owner_id).first()
        result.append({
            "file_id": str(file.id),
            "name": file.name,
            "size": file.size,
            "content_type": file.content_type,
            "permission": share.permission,
            "owner_email": owner.email if owner else "unknown",
            "owner_name": owner.full_name if owner else "unknown",
            "share_id": str(share.id)
        })
    return result

@router.get("/file/{file_id}/shares")
def list_file_shares(file_id: str, db: Session = Depends(get_db),
                     current_user=Depends(get_current_user)):
    file = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.owner_id == current_user.id
    ).first()
    if not file:
        raise HTTPException(404, "File not found")

    shares = db.query(FileShare).filter(FileShare.file_id == file_id).all()
    result = []
    for share in shares:
        user = db.query(User).filter(User.id == share.shared_with_id).first()
        result.append({
            "share_id": str(share.id),
            "email": user.email if user else "unknown",
            "name": user.full_name if user else "unknown",
            "permission": share.permission
        })
    return result

@router.patch("/share/{share_id}")
def update_permission(share_id: str, req: UpdatePermission,
                      db: Session = Depends(get_db),
                      current_user=Depends(get_current_user)):
    share = db.query(FileShare).filter(FileShare.id == share_id,
                                        FileShare.owner_id == current_user.id).first()
    if not share:
        raise HTTPException(404, "Share not found")
    share.permission = req.permission
    db.commit()
    return {"message": "Permission updated"}

@router.delete("/share/{share_id}")
def revoke_share(share_id: str, db: Session = Depends(get_db),
                 current_user=Depends(get_current_user)):
    share = db.query(FileShare).filter(
        FileShare.id == share_id,
        FileShare.owner_id == current_user.id
    ).first()
    if not share:
        raise HTTPException(404, "Share not found")
    db.delete(share)
    db.commit()
    return {"message": "Access revoked"}

@router.get("/shared-file/{file_id}/download")
def download_shared_file(file_id: str, db: Session = Depends(get_db),
                          current_user=Depends(get_current_user)):
    share = db.query(FileShare).filter(
        FileShare.file_id == file_id,
        FileShare.shared_with_id == current_user.id
    ).first()
    if not share:
        raise HTTPException(403, "You don't have access to this file")

    from fastapi.responses import StreamingResponse
    import boto3
    from botocore.config import Config
    from app.config import settings

    file = db.query(FileModel).filter(FileModel.id == file_id).first()
    if not file:
        raise HTTPException(404, "File not found")

    s3 = boto3.client(
        "s3",
        endpoint_url=f"http://{settings.MINIO_ENDPOINT}",
        aws_access_key_id=settings.MINIO_ACCESS_KEY,
        aws_secret_access_key=settings.MINIO_SECRET_KEY,
        config=Config(signature_version="s3v4"),
        region_name="us-east-1"
    )
    obj = s3.get_object(Bucket=settings.MINIO_BUCKET, Key=file.storage_key)

    def iter_content():
        for chunk in obj['Body'].iter_chunks(chunk_size=8192):
            yield chunk

    return StreamingResponse(
        iter_content(),
        media_type=file.content_type or "application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{file.name}"'}
    )
