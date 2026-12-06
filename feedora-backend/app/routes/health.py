import inspect
from datetime import datetime, timezone

from fastapi import APIRouter, Request
from pymongo.errors import PyMongoError

from app.config.database import db_manager, get_db
from app.config.settings import settings

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check(request: Request) -> dict:
    """Return service and database health status."""
    db_connected = await db_manager.ping()
    if not db_connected:
        override = request.app.dependency_overrides.get(get_db)
        if override is not None:
            try:
                db = override()
                if inspect.isawaitable(db):
                    db = await db
                await db.command("ping")
                db_connected = True
            except (PyMongoError, RuntimeError):
                db_connected = False

    return {
        "status": "ok" if db_connected else "degraded",
        "message": (
            "Backend and database are connected"
            if db_connected
            else "Backend is running, but database is not connected"
        ),
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "database": {
            "connected": db_connected,
            "name": settings.mongodb_db_name,
        },
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
