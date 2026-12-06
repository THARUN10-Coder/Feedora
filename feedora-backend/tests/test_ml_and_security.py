import json
import os
import subprocess
import threading
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import httpx
import pytest
from bson import ObjectId

from app.config.settings import settings
from app.models.donation import DONATIONS_COLLECTION
from app.models.donation_request import DONATION_REQUESTS_COLLECTION
from tests.conftest import auth_headers, create_user_and_token, default_timelines


@pytest.fixture(scope="module")
def live_ml_server_url():
    """Start the standalone Smart NGO Recommendation ML service on an isolated test port."""
    backend_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    ml_dir = os.path.abspath(
        os.path.join(backend_root, "..", "smart_ngo_backend", "smart_ngo_backend")
    )
    ml_py = os.path.abspath(
        os.path.join(backend_root, "..", "smart_ngo_backend", "venv", "Scripts", "python.exe")
    )
    if not os.path.exists(ml_py):
        pytest.skip("ML service virtual environment is not present.")

    port = 8011
    proc = subprocess.Popen(
        [
            ml_py,
            "-m",
            "uvicorn",
            "app:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
            "--log-level",
            "warning",
        ],
        cwd=ml_dir,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    base_url = f"http://127.0.0.1:{port}"
    with httpx.Client(timeout=2.0, trust_env=False) as client:
        for _ in range(40):
            try:
                r = client.get(f"{base_url}/health")
                if r.status_code == 200 and r.json().get("model_loaded") is True:
                    break
            except Exception:
                time.sleep(0.25)
        else:
            proc.terminate()
            raise RuntimeError("ML service did not become healthy in time.")

    try:
        yield base_url
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


def _start_faulty_ml(mode_holder):
    class FaultyHandler(BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

        def _send_bytes(self, status_code: int, payload: bytes):
            self.send_response(status_code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(payload)

        def do_POST(self):
            length = int(self.headers.get("Content-Length", "0"))
            if length > 0:
                self.rfile.read(length)
            mode = mode_holder["mode"]
            if mode == "slow":
                time.sleep(1.2)
                try:
                    self._send_bytes(200, b"{}")
                except OSError:
                    pass
            elif mode == "bad_json":
                self._send_bytes(200, b"not-json")
            elif mode == "bad_schema":
                self._send_bytes(200, json.dumps({"wrong": True}).encode())

    httpd = ThreadingHTTPServer(("127.0.0.1", 8913), FaultyHandler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd


async def test_ml_recommendations_end_to_end_and_fault_handling(
    api_client, test_db, live_ml_server_url
):
    _, donor_tok = await create_user_and_token(
        api_client, test_db, full_name="ML Donor", email="mld@example.com", role="donor"
    )
    _, ngo_tok = await create_user_and_token(
        api_client, test_db, full_name="ML NGO", email="mln@example.com", role="ngo"
    )

    c_res = await api_client.post(
        "/api/donor/donations",
        headers=auth_headers(donor_tok),
        json={
            "food_name": "Chennai Veg Thali",
            "food_category": "Cooked Meals",
            "description": "Fresh sealed vessels",
            "quantity": 15,
            "quantity_unit": "kg",
            **default_timelines(4.0),
            "pickup_address": "Anna Nagar, Chennai",
            "location": {"latitude": 13.0827, "longitude": 80.2707},
            "safety_confirmed": True,
        },
    )
    assert c_res.status_code == 201
    don_id = c_res.json()["id"]

    # Auth & security checks
    assert (
        await api_client.post(f"/api/donor/donations/{don_id}/recommendations", json={})
    ).status_code == 401
    assert (
        await api_client.post(
            f"/api/donor/donations/{don_id}/recommendations",
            headers=auth_headers(ngo_tok),
            json={},
        )
    ).status_code == 403

    # Valid call against live ML microservice
    orig_url = settings.ml_service_url
    orig_timeout = settings.ml_service_timeout_seconds
    settings.ml_service_url = live_ml_server_url
    settings.ml_service_timeout_seconds = 5.0
    try:
        rec = await api_client.post(
            f"/api/donor/donations/{don_id}/recommendations",
            headers=auth_headers(donor_tok),
            json={"diet_type": "veg", "pickup_required": 1, "top_n": 3},
        )
        assert rec.status_code == 200, rec.text
        data = rec.json()
        assert data["total_recommendations"] == 3
        assert data["ml_category_used"] == "cooked"
        assert "do not certify food safety" in data["advisory_note"].lower()
        assert (
            await test_db[DONATION_REQUESTS_COLLECTION].count_documents(
                {"donation_id": ObjectId(don_id)}
            )
            == 0
        )

        # Timeout (504) and invalid JSON/schema (502)
        mode_holder = {"mode": "slow"}
        faulty = _start_faulty_ml(mode_holder)
        try:
            settings.ml_service_url = "http://127.0.0.1:8913"
            settings.ml_service_timeout_seconds = 0.3
            assert (
                await api_client.post(
                    f"/api/donor/donations/{don_id}/recommendations",
                    headers=auth_headers(donor_tok),
                    json={},
                )
            ).status_code == 504

            settings.ml_service_timeout_seconds = 3.0
            for mode in ("bad_json", "bad_schema"):
                mode_holder["mode"] = mode
                assert (
                    await api_client.post(
                        f"/api/donor/donations/{don_id}/recommendations",
                        headers=auth_headers(donor_tok),
                        json={},
                    )
                ).status_code == 502
        finally:
            faulty.shutdown()

        # Unavailable ML service -> 503, main app remains operational
        settings.ml_service_url = "http://127.0.0.1:59998"
        down_res = await api_client.post(
            f"/api/donor/donations/{don_id}/recommendations",
            headers=auth_headers(donor_tok),
            json={},
        )
        assert down_res.status_code == 503
        assert (await api_client.get("/api/health")).status_code == 200
        assert (
            await api_client.get("/api/donor/donations", headers=auth_headers(donor_tok))
        ).status_code == 200

        # Expired donation blocked -> 409
        await test_db[DONATIONS_COLLECTION].update_one(
            {"_id": ObjectId(don_id)},
            {"$set": {"collection_deadline": datetime.now(timezone.utc) - timedelta(minutes=1)}},
        )
        assert (
            await api_client.post(
                f"/api/donor/donations/{don_id}/recommendations",
                headers=auth_headers(donor_tok),
                json={},
            )
        ).status_code == 409
    finally:
        settings.ml_service_url = orig_url
        settings.ml_service_timeout_seconds = orig_timeout
