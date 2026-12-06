import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config.database import close_mongo_connection, connect_to_mongo
from app.config.settings import settings
from app.middleware.error_handler import register_exception_handlers
from app.routes.access import router as access_router
from app.routes.admin import router as admin_router
from app.routes.admin_tasks import router as admin_tasks_router
from app.routes.auth import router as auth_router
from app.routes.donor_donations import router as donor_donations_router
from app.routes.donor_requests import router as donor_requests_router
from app.routes.health import router as health_router
from app.routes.ngo_donations import router as ngo_donations_router
from app.routes.ngo_requests import router as ngo_requests_router
from app.routes.notifications import router as notifications_router
from app.routes.volunteer_tasks import router as volunteer_tasks_router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Manage application startup and shutdown lifecycle."""
    if (
        settings.environment.lower() == "production"
        and settings.jwt_secret_key == "dev-only-change-jwt-secret-key-in-env"
    ):
        logger.warning(
            "Default JWT secret key detected in production mode; configure JWT_SECRET_KEY."
        )
    await connect_to_mongo()
    try:
        yield
    finally:
        await close_mongo_connection()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    application = FastAPI(
        title=settings.app_name,
        description=settings.app_description,
        version=settings.app_version,
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)
    application.include_router(health_router, prefix="/api")
    application.include_router(auth_router, prefix="/api")
    application.include_router(access_router, prefix="/api")
    application.include_router(admin_router, prefix="/api")
    application.include_router(donor_donations_router, prefix="/api")
    application.include_router(donor_requests_router, prefix="/api")
    application.include_router(ngo_donations_router, prefix="/api")
    application.include_router(ngo_requests_router, prefix="/api")
    application.include_router(admin_tasks_router, prefix="/api")
    application.include_router(volunteer_tasks_router, prefix="/api")
    application.include_router(notifications_router, prefix="/api")

    return application


app = create_app()
