import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import text

from app.core.config import settings
from app.db.session import get_db

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("eduplus")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: log message
    logger.info("EDUPLUS API starting")
    yield
    # Shutdown action (if any)
    logger.info("EDUPLUS API shutting down")

app = FastAPI(
    title="EDUPLUS API",
    version="0.1.0",
    lifespan=lifespan
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": "eduplus-api",
        "version": "0.1.0"
    }

@app.get("/db-ping")
async def db_ping(db: AsyncSession = Depends(get_db)):
    try:
        result = await db.execute(text("SELECT 1"))
        # Consume the result row to ensure query execution was fully round-tripped
        val = result.scalar()
        logger.info(f"Database ping result: {val}")
        return {"db": "connected"}
    except Exception as e:
        logger.error(f"Database connection error: {e}")
        return {"db": "disconnected", "error": str(e)}
