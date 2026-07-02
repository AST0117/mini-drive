from pydantic import BaseModel
from fastapi import APIRouter, UploadFile, File as UploadFileField, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import Optional
import boto3
from botocore.config import Config
from app.database import get_db
from app.services.storage import upload_file as storage_upload, delete_file as storage_delete
from app.models.file import File as FileModel, FileStatus
from app.utils.auth import get_current_user
from app.services.activity import log_activity
from app.config import settings
import uuid

router = APIRouter(prefix="/files", tags=["files"])

def get_s3():
    return boto3.client(
        "s3",
        endpoint_url=f"http://{settings.MINIO_ENDPOINT}",
        aws_access_key_id=settings.MINIO_ACCESS_KEY,
        aws_secret_access_key=settings.MINIO_SECRET_KEY,
        config=Config(signature_version="s3v4"),
        region_name="us-east-1"
    )

@router.get("")
@router.get("/")
def list_files(folder_id: Optional[str] = None, db: Session = Depends(get_db),
               current_user=Depends(get_current_user)):
    query = db.query(FileModel).filter(
        FileModel.owner_id == current_user.id,
        FileModel.status == FileStatus.active
    )
    if folder_id:
        query = query.filter(FileModel.folder_id == folder_id)
    return query.all()

@router.get("/trash")
def list_trash(db: Session = Depends(get_db),
               current_user=Depends(get_current_user)):
    return db.query(FileModel).filter(
        FileModel.owner_id == current_user.id,
        FileModel.status == FileStatus.trashed
    ).all()

@router.post("/upload")
async def upload(file: UploadFile = UploadFileField(...),
                 folder_id: Optional[str] = None,
                 db: Session = Depends(get_db),
                 current_user=Depends(get_current_user)):
    file_key = f"{current_user.id}/{uuid.uuid4()}/{file.filename}"
    storage_upload(file_key, file.file, file.content_type)
    db_file = FileModel(
        name=file.filename,
        original_name=file.filename,
        size=file.size,
        content_type=file.content_type,
        storage_key=file_key,
        owner_id=current_user.id,
        folder_id=folder_id
    )
    db.add(db_file)
    db.commit()
    db.refresh(db_file)
    return db_file

@router.get("/{file_id}/download")
def download(file_id: str, db: Session = Depends(get_db),
             current_user=Depends(get_current_user)):
    f = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.owner_id == current_user.id
    ).first()
    if not f:
        raise HTTPException(404, "File not found")

    s3 = get_s3()
    try:
        obj = s3.get_object(Bucket=settings.MINIO_BUCKET, Key=f.storage_key)
    except Exception as e:
        raise HTTPException(500, f"Storage error: {str(e)}")

    def iter_content():
        for chunk in obj['Body'].iter_chunks(chunk_size=8192):
            yield chunk

    return StreamingResponse(
        iter_content(),
        media_type=f.content_type or "application/octet-stream",
        headers={
            "Content-Disposition": f'attachment; filename="{f.name}"',
            "Content-Length": str(obj.get("ContentLength", "")),
            "Access-Control-Allow-Origin": "*"
        }
    )

@router.delete("/{file_id}")
def trash_file(file_id: str, db: Session = Depends(get_db),
               current_user=Depends(get_current_user)):
    f = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.owner_id == current_user.id
    ).first()
    if not f:
        raise HTTPException(404)
    f.status = FileStatus.trashed
    db.commit()
    log_activity(db, current_user.id, 'delete', file_name=f.name, file_id=f.id)
    return {"message": "Moved to trash"}

@router.post("/{file_id}/restore")
def restore_file(file_id: str, db: Session = Depends(get_db),
                 current_user=Depends(get_current_user)):
    f = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.owner_id == current_user.id
    ).first()
    if not f:
        raise HTTPException(404)
    f.status = FileStatus.active
    db.commit()
    log_activity(db, current_user.id, 'restore', file_name=f.name, file_id=f.id)
    return {"message": "File restored"}

@router.post("/{file_id}/share")
def share_file(file_id: str, db: Session = Depends(get_db),
               current_user=Depends(get_current_user)):
    f = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.owner_id == current_user.id
    ).first()
    if not f:
        raise HTTPException(404)
    f.is_shared = True
    f.share_token = str(uuid.uuid4())
    db.commit()
    return {"share_link": f"/share/{f.share_token}"}


@router.get("/search")
def search_files(q: str, db: Session = Depends(get_db),
                 current_user=Depends(get_current_user)):
    if not q or len(q.strip()) < 1:
        return []
    return db.query(FileModel).filter(
        FileModel.owner_id == current_user.id,
        FileModel.status == FileStatus.active,
        FileModel.name.ilike(f"%{q.strip()}%")
    ).limit(50).all()


from pydantic import BaseModel as PydanticBase

class Base64Upload(PydanticBase):
    filename: str
    content_type: str
    data: str  # base64 encoded
    folder_id: str | None = None

@router.post("/upload-b64")
async def upload_base64(req: Base64Upload, db: Session = Depends(get_db),
                        current_user=Depends(get_current_user)):
    import base64, io
    try:
        file_data = base64.b64decode(req.data)
    except Exception:
        raise HTTPException(400, "Invalid base64 data")

    file_key = f"{current_user.id}/{uuid.uuid4()}/{req.filename}"
    storage_upload(file_key, io.BytesIO(file_data), req.content_type)

    db_file = FileModel(
        name=req.filename,
        original_name=req.filename,
        size=len(file_data),
        content_type=req.content_type,
        storage_key=file_key,
        owner_id=current_user.id,
        folder_id=req.folder_id
    )
    db.add(db_file)
    db.commit()
    db.refresh(db_file)
    return db_file


@router.get("/quota")
def get_quota(db: Session = Depends(get_db),
              current_user=Depends(get_current_user)):
    from sqlalchemy import func

    QUOTA_BYTES = 1 * 1024 * 1024 * 1024  # 1 GB quota

    # Total used
    result = db.query(func.sum(FileModel.size)).filter(
        FileModel.owner_id == current_user.id,
        FileModel.status == FileStatus.active
    ).scalar() or 0

    # By type
    image_size = db.query(func.sum(FileModel.size)).filter(
        FileModel.owner_id == current_user.id,
        FileModel.status == FileStatus.active,
        FileModel.content_type.like("image/%")
    ).scalar() or 0

    doc_size = db.query(func.sum(FileModel.size)).filter(
        FileModel.owner_id == current_user.id,
        FileModel.status == FileStatus.active,
        FileModel.content_type.in_(["application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"])
    ).scalar() or 0

    video_size = db.query(func.sum(FileModel.size)).filter(
        FileModel.owner_id == current_user.id,
        FileModel.status == FileStatus.active,
        FileModel.content_type.like("video/%")
    ).scalar() or 0

    other_size = int(result) - int(image_size) - int(doc_size) - int(video_size)

    file_count = db.query(func.count(FileModel.id)).filter(
        FileModel.owner_id == current_user.id,
        FileModel.status == FileStatus.active
    ).scalar() or 0

    return {
        "used": int(result),
        "quota": QUOTA_BYTES,
        "percent": round((int(result) / QUOTA_BYTES) * 100, 1),
        "file_count": int(file_count),
        "breakdown": {
            "images": int(image_size),
            "documents": int(doc_size),
            "videos": int(video_size),
            "other": max(0, int(other_size))
        }
    }


class RenameRequest(BaseModel):
    name: str

@router.patch("/{file_id}/rename")
def rename_file(file_id: str, req: RenameRequest, db: Session = Depends(get_db),
                current_user=Depends(get_current_user)):
    if not req.name.strip():
        raise HTTPException(400, "Name cannot be empty")
    f = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.owner_id == current_user.id
    ).first()
    if not f:
        raise HTTPException(404, "File not found")
    old_name = f.name
    f.name = req.name.strip()
    db.commit()
    db.refresh(f)
    log_activity(db, current_user.id, 'rename', file_name=f.name, file_id=f.id, detail=f'Renamed from "{old_name}"')
    return f
