from sqlalchemy import Column, String, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
import uuid, datetime, enum

class PermissionLevel(str, enum.Enum):
    viewer = "viewer"
    editor = "editor"

class FileShare(Base):
    __tablename__ = "file_shares"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    file_id = Column(UUID(as_uuid=True), ForeignKey("files.id"), nullable=False)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    shared_with_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    permission = Column(Enum(PermissionLevel), default=PermissionLevel.viewer)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
