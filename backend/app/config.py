from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://driveuser:drivepass@127.0.0.1/drivedb"
    REDIS_URL: str = "redis://127.0.0.1:6379"
    MINIO_ENDPOINT: str = "127.0.0.1:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin"
    MINIO_BUCKET: str = "drive-files"
    MINIO_PUBLIC_URL: Optional[str] = "https://verbose-happiness-x5xq6g655pqjc9qgp-9000.app.github.dev"
    SECRET_KEY: str = "your-secret-key-change-this"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080

settings = Settings()
