import os
import shutil
import subprocess
import tempfile
import time
from datetime import datetime, timedelta, timezone

import httpx
import pymongo
import pytest
import pytest_asyncio
from bson import ObjectId

from app.config.database import get_db
from app.main import app
from app.models.indexes import ensure_indexes
from app.models.user import USERS_COLLECTION, UserModel
from app.utils.security import hash_password


MONGOD_EXE = r"C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe"
TEST_MONGO_PORT = 27098
TEST_DB_NAME = "feedora_test_isolated"


@pytest.fixture(scope="session")
def mongo_uri():
    """Start an isolated local MongoDB 8.2 server for backend tests unless TEST_MONGODB_URI is set."""
    external_uri = os.environ.get("TEST_MONGODB_URI")
    if external_uri:
        yield external_uri
        return

    if not os.path.exists(MONGOD_EXE):
        pytest.skip("Local mongod.exe not found and TEST_MONGODB_URI is not set.")

    temp_dir = tempfile.mkdtemp(prefix="feedora_pytest_mongo_")
    proc = subprocess.Popen(
        [
            MONGOD_EXE,
            "--dbpath",
            temp_dir,
            "--port",
            str(TEST_MONGO_PORT),
            "--bind_ip",
            "127.0.0.1",
            "--quiet",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    uri = f"mongodb://127.0.0.1:{TEST_MONGO_PORT}"
    for _ in range(40):
        try:
            sync_client = pymongo.MongoClient(uri, serverSelectionTimeoutMS=500)
            sync_client.admin.command("ping")
            sync_client.close()
            break
        except Exception:
            time.sleep(0.2)
    else:
        proc.terminate()
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise RuntimeError("Isolated test mongod failed to start.")

    try:
        yield uri
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=3)
        shutil.rmtree(temp_dir, ignore_errors=True)


@pytest_asyncio.fixture()
async def test_db(mongo_uri):
    """Provide a clean isolated AsyncDatabase with real indexes before each test."""
    client = pymongo.AsyncMongoClient(mongo_uri, serverSelectionTimeoutMS=2000)
    db = client.get_database(TEST_DB_NAME)

    for col_name in await db.list_collection_names():
        await db[col_name].delete_many({})
    await ensure_indexes(db)

    app.dependency_overrides[get_db] = lambda: db
    try:
        yield db
    finally:
        app.dependency_overrides.clear()
        for col_name in await db.list_collection_names():
            await db[col_name].delete_many({})
        await client.aclose()


@pytest_asyncio.fixture()
async def api_client(test_db):
    """Provide an ASGI AsyncClient wired directly to the FastAPI app."""
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        yield client


async def create_user_and_token(
    api_client: httpx.AsyncClient,
    test_db,
    *,
    full_name: str,
    email: str,
    role: str,
    password: str = "Password123",
    phone: str = "9876543210",
    address: str | None = "12 MG Road",
    organization_name: str | None = None,
    is_active: bool = True,
) -> tuple[dict, str]:
    """Seed a user in real MongoDB and obtain an authenticated JWT via POST /api/auth/login."""
    user_model = UserModel(
        full_name=full_name,
        email=email.strip().lower(),
        hashed_password=hash_password(password),
        phone=phone,
        role=role,
        address=address,
        organization_name=organization_name,
        is_active=is_active,
    )
    doc = user_model.to_mongo()
    res = await test_db[USERS_COLLECTION].insert_one(doc)
    doc["_id"] = res.inserted_id

    if not is_active:
        return {**doc, "id": str(doc["_id"])}, ""

    login_resp = await api_client.post(
        "/api/auth/login",
        json={"email": email.strip().lower(), "password": password},
    )
    assert login_resp.status_code == 200, login_resp.text
    token = login_resp.json()["access_token"]
    user_data = login_resp.json()["user"]
    return user_data, token


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def default_timelines(hours_ahead: float = 4.0) -> dict[str, str]:
    now = datetime.now(timezone.utc)
    return {
        "preparation_time": (now - timedelta(hours=1)).isoformat(),
        "packing_time": (now - timedelta(minutes=20)).isoformat(),
        "collection_deadline": (now + timedelta(hours=hours_ahead)).isoformat(),
    }
