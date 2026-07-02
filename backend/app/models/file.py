from sqlalchemy import Column, String, Integer, Boolean, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base
import uuid, enum, datetime

class FileStatus(str, enum.Enum):
    active = "active"
    trashed = "trashed"

class File(Base):
    __tablename__ = "files"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String, nullable=False)
    original_name = Column(String, nullable=False)
    size = Column(Integer)
    content_type = Column(String)
    storage_key = Column(String, unique=True)   # MinIO object key
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    folder_id = Column(UUID(as_uuid=True), ForeignKey("folders.id"), nullable=True)
    status = Column(Enum(FileStatus), default=FileStatus.active)
    is_shared = Column(Boolean, default=False)
    share_token = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow)