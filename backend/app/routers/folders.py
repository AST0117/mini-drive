from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.models.folder import Folder
from app.models.file import File as FileModel
from app.utils.auth import get_current_user

router = APIRouter(prefix="/folders", tags=["folders"])

class FolderCreate(BaseModel):
    name: str
    parent_id: Optional[str] = None

class FolderRename(BaseModel):
    name: str

@router.get("/")
def list_folders(parent_id: Optional[str] = None, db: Session = Depends(get_db),
                 current_user=Depends(get_current_user)):
    query = db.query(Folder).filter(Folder.owner_id == current_user.id)
    if parent_id:
        query = query.filter(Folder.parent_id == parent_id)
    else:
        query = query.filter(Folder.parent_id == None)
    return query.all()

@router.post("/")
def create_folder(req: FolderCreate, db: Session = Depends(get_db),
                  current_user=Depends(get_current_user)):
    folder = Folder(name=req.name, owner_id=current_user.id, parent_id=req.parent_id)
    db.add(folder)
    db.commit()
    db.refresh(folder)
    return folder

@router.patch("/{folder_id}")
def rename_folder(folder_id: str, req: FolderRename, db: Session = Depends(get_db),
                  current_user=Depends(get_current_user)):
    folder = db.query(Folder).filter(
        Folder.id == folder_id, Folder.owner_id == current_user.id
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found")
    folder.name = req.name
    db.commit()
    db.refresh(folder)
    return folder

@router.delete("/{folder_id}")
def delete_folder(folder_id: str, db: Session = Depends(get_db),
                  current_user=Depends(get_current_user)):
    folder = db.query(Folder).filter(
        Folder.id == folder_id, Folder.owner_id == current_user.id
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found")
    db.delete(folder)
    db.commit()
    return {"message": "Folder deleted"}

@router.patch("/{folder_id}/move-file/{file_id}")
def move_file(folder_id: str, file_id: str, db: Session = Depends(get_db),
              current_user=Depends(get_current_user)):
    file = db.query(FileModel).filter(
        FileModel.id == file_id, FileModel.owner_id == current_user.id
    ).first()
    if not file:
        raise HTTPException(404, "File not found")
    folder = db.query(Folder).filter(
        Folder.id == folder_id, Folder.owner_id == current_user.id
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found")
    file.folder_id = folder_id
    db.commit()
    return {"message": "File moved"}

@router.patch("/root/move-file/{file_id}")
def move_file_to_root(file_id: str, db: Session = Depends(get_db),
                      current_user=Depends(get_current_user)):
    file = db.query(FileModel).filter(
        FileModel.id == file_id, FileModel.owner_id == current_user.id
    ).first()
    if not file:
        raise HTTPException(404, "File not found")
    file.folder_id = None
    db.commit()
    return {"message": "File moved to root"}


@router.patch("/{folder_id}/rename")
def rename_folder_inline(folder_id: str, req: FolderRename,
                          db: Session = Depends(get_db),
                          current_user=Depends(get_current_user)):
    if not req.name.strip():
        raise HTTPException(400, "Name cannot be empty")
    folder = db.query(Folder).filter(
        Folder.id == folder_id,
        Folder.owner_id == current_user.id
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found")
    folder.name = req.name.strip()
    db.commit()
    db.refresh(folder)
    return folder
