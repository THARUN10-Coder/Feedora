import logging

from fastapi import HTTPException, status
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from app.config.settings import settings
from app.models.indexes import ensure_indexes

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Centralized manager for the PyMongo Async client and database handle."""

    def __init__(self) -> None:
        self.client: AsyncMongoClient | None = None
        self.database: AsyncDatabase | None = None

    async def connect(self) -> bool:
        """Initialize the AsyncMongoClient and verify connectivity with a ping."""
        if not settings.mongodb_uri:
            logger.warning(
                "MONGODB_URI is not configured; skipping MongoDB connection."
            )
            return False

        client: AsyncMongoClient | None = None
        try:
            client = AsyncMongoClient(
                settings.mongodb_uri,
                serverSelectionTimeoutMS=settings.mongodb_server_selection_timeout_ms,
            )
            await client.admin.command("ping")
            self.client = client
            self.database = client.get_database(settings.mongodb_db_name)
            await ensure_indexes(self.database)
            logger.info(
                "Connected to MongoDB database '%s'.", settings.mongodb_db_name
            )
            return True
        except (PyMongoError, ValueError) as exc:
            logger.error("Failed to connect to MongoDB: %s", exc)
            if client is not None:
                await client.aclose()
            self.client = None
            self.database = None
            return False

    async def close(self) -> None:
        """Close the AsyncMongoClient and clear stored handles."""
        if self.client is not None:
            await self.client.aclose()
            self.client = None
            self.database = None
            logger.info("MongoDB connection closed.")

    async def ping(self) -> bool:
        """Verify active MongoDB connectivity."""
        if self.client is None:
            return False
        try:
            await self.client.admin.command("ping")
            return True
        except PyMongoError as exc:
            logger.error("MongoDB ping failed: %s", exc)
            return False


db_manager = DatabaseManager()


async def connect_to_mongo() -> bool:
    """Connect to MongoDB during application startup."""
    return await db_manager.connect()


async def close_mongo_connection() -> None:
    """Close MongoDB connection during application shutdown."""
    await db_manager.close()


def get_database() -> AsyncDatabase:
    """Return the active AsyncDatabase instance for application services."""
    if db_manager.database is None:
        raise RuntimeError(
            "MongoDB database is not connected. Verify MONGODB_URI and connectivity."
        )
    return db_manager.database


def get_mongo_client() -> AsyncMongoClient:
    """Return the active AsyncMongoClient instance."""
    if db_manager.client is None:
        raise RuntimeError(
            "MongoDB client is not connected. Verify MONGODB_URI and connectivity."
        )
    return db_manager.client


def get_db() -> AsyncDatabase:
    """FastAPI dependency returning the active AsyncDatabase or 503 if unavailable."""
    try:
        return get_database()
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        ) from exc
