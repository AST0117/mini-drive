import logging
import traceback
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.routers import auth, files, folders, share, collab, activity
from app.database import Base, engine

logging.basicConfig(level=logging.INFO)
# Silence boto3/botocore debug spam
logging.getLogger("botocore").setLevel(logging.WARNING)
logging.getLogger("boto3").setLevel(logging.WARNING)
logging.getLogger("urllib3").setLevel(logging.WARNING)

logger = logging.getLogger(__name__)

app = FastAPI(title="Mini Drive API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled exception: %s", traceback.format_exc())
    return JSONResponse(status_code=500, content={"detail": str(exc), "type": type(exc).__name__})

app.include_router(auth.router)
app.include_router(files.router)
app.include_router(folders.router)
app.include_router(share.router)
app.include_router(collab.router)
app.include_router(activity.router)

@app.on_event("startup")
async def startup():
    try:
        from app.models import user, file, folder
        from app.models.share import FileShare
        from app.models.activity import Activity
        Base.metadata.create_all(bind=engine)
        logger.info("✅ Database tables created")
    except Exception as e:
        logger.error("❌ DB init failed: %s", traceback.format_exc())
    try:
        from app.services.storage import ensure_bucket
        ensure_bucket()
        logger.info("✅ MinIO bucket ready")
    except Exception as e:
        logger.error("❌ MinIO init failed: %s", e)

@app.get("/health")
def health():
    return {"status": "ok"}
