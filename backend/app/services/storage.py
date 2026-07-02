import boto3
from botocore.config import Config
from app.config import settings

s3 = boto3.client(
    "s3",
    endpoint_url=f"http://{settings.MINIO_ENDPOINT}",
    aws_access_key_id=settings.MINIO_ACCESS_KEY,
    aws_secret_access_key=settings.MINIO_SECRET_KEY,
    config=Config(signature_version="s3v4"),
    region_name="us-east-1"
)

def ensure_bucket():
    buckets = [b["Name"] for b in s3.list_buckets()["Buckets"]]
    if settings.MINIO_BUCKET not in buckets:
        s3.create_bucket(Bucket=settings.MINIO_BUCKET)

def upload_file(file_key: str, file_obj, content_type: str):
    s3.upload_fileobj(
        file_obj, settings.MINIO_BUCKET, file_key,
        ExtraArgs={"ContentType": content_type}
    )

def get_presigned_url(file_key: str, expires: int = 3600) -> str:
    return s3.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.MINIO_BUCKET, "Key": file_key},
        ExpiresIn=expires
    )

def delete_file(file_key: str):
    s3.delete_object(Bucket=settings.MINIO_BUCKET, Key=file_key)
