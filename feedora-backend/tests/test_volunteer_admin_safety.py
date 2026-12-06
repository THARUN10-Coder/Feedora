from datetime import datetime, timedelta, timezone

from bson import ObjectId

from app.models.donation import DONATIONS_COLLECTION
from tests.conftest import auth_headers, create_user_and_token, default_timelines


async def test_volunteer_lifecycle_duplicates_and_admin_oversight(api_client, test_db):
    _, donor_tok = await create_user_and_token(
        api_client, test_db, full_name="Donor V", email="dv@example.com", role="donor"
    )
    _, ngo_tok = await create_user_and_token(
        api_client,
        test_db,
        full_name="NGO V",
        email="ngov@example.com",
        role="ngo",
        address="88 Community Rd",
        organization_name="Care Foundation",
    )
    vol1, vol1_tok = await create_user_and_token(
        api_client, test_db, full_name="Vol One", email="v1@example.com", role="volunteer"
    )
    vol2, vol2_tok = await create_user_and_token(
        api_client, test_db, full_name="Vol Two", email="v2@example.com", role="volunteer"
    )
    admin_u, admin_tok = await create_user_and_token(
        api_client, test_db, full_name="Admin Root", email="adm@example.com", role="admin"
    )

    # Create -> request -> approve
    d_res = await api_client.post(
        "/api/donor/donations",
        headers=auth_headers(donor_tok),
        json={
            "food_name": "Roti & Curry",
            "food_category": "Cooked Meals",
            "description": "Packed hot",
            "quantity": 40,
            "quantity_unit": "meals",
            **default_timelines(4.0),
            "pickup_address": "10 Main St",
            "safety_confirmed": True,
        },
    )
    don_id = d_res.json()["id"]
    req_res = await api_client.post(
        "/api/ngo/requests",
        headers=auth_headers(ngo_tok),
        json={"donation_id": don_id, "request_message": "Can receive now"},
    )
    req_id = req_res.json()["id"]
    assert (
        await api_client.patch(
            f"/api/donor/requests/{req_id}/approve", headers=auth_headers(donor_tok)
        )
    ).status_code == 200

    # Non-admin cannot assign volunteer -> 403
    assert (
        await api_client.post(
            "/api/admin/tasks",
            headers=auth_headers(vol1_tok),
            json={"request_id": req_id, "volunteer_id": vol1["id"]},
        )
    ).status_code == 403

    # Admin assigns vol1 -> 201
    asg = await api_client.post(
        "/api/admin/tasks",
        headers=auth_headers(admin_tok),
        json={"request_id": req_id, "volunteer_id": vol1["id"]},
    )
    assert asg.status_code == 201, asg.text
    task = asg.json()
    assert task["delivery_address"] == "88 Community Rd"
    assert task["preparation_time"] is not None
    assert task["packing_time"] is not None

    # Duplicate volunteer task for same donation blocked -> 409
    dup_task = await api_client.post(
        "/api/admin/tasks",
        headers=auth_headers(admin_tok),
        json={"request_id": req_id, "volunteer_id": vol2["id"]},
    )
    assert dup_task.status_code == 409

    # Cross-volunteer blocked -> 403; cannot deliver before collect -> 409
    assert (
        await api_client.patch(
            f"/api/volunteer/tasks/{task['id']}/collect", headers=auth_headers(vol2_tok)
        )
    ).status_code == 403
    assert (
        await api_client.patch(
            f"/api/volunteer/tasks/{task['id']}/deliver", headers=auth_headers(vol1_tok)
        )
    ).status_code == 409

    # Collect -> Delivered
    col = await api_client.patch(
        f"/api/volunteer/tasks/{task['id']}/collect", headers=auth_headers(vol1_tok)
    )
    assert col.status_code == 200 and col.json()["status"] == "collected"
    assert col.json()["donation_status"] == "collected"
    assert col.json()["collected_at"] is not None

    deliv = await api_client.patch(
        f"/api/volunteer/tasks/{task['id']}/deliver", headers=auth_headers(vol1_tok)
    )
    assert deliv.status_code == 200 and deliv.json()["status"] == "delivered"
    assert deliv.json()["donation_status"] == "delivered"
    assert deliv.json()["delivered_at"] is not None

    # Admin dashboard, self-deactivation prevention, no password exposure
    dash = await api_client.get("/api/admin/dashboard", headers=auth_headers(admin_tok))
    assert dash.status_code == 200
    d_body = dash.json()
    assert d_body["total_users"] == 5
    assert d_body["completed_donations"] == 1
    assert d_body["total_tasks"] == 1

    self_deact = await api_client.patch(
        f"/api/admin/users/{admin_u['id']}/status",
        headers=auth_headers(admin_tok),
        json={"is_active": False, "reason": "Self test"},
    )
    assert self_deact.status_code == 400

    users_list = await api_client.get(
        "/api/admin/users?search=Vol", headers=auth_headers(admin_tok)
    )
    assert users_list.status_code == 200
    for item in users_list.json()["items"]:
        assert "hashed_password" not in item

    # Real notifications persisted and scoped per user
    donor_notifs = await api_client.get(
        "/api/notifications", headers=auth_headers(donor_tok)
    )
    assert donor_notifs.status_code == 200
    d_nlist = donor_notifs.json()
    assert len(d_nlist) >= 3
    assert any("Delivered" in n["title"] for n in d_nlist)
    first_id = d_nlist[0]["id"]
    assert (
        await api_client.patch(
            f"/api/notifications/{first_id}/read", headers=auth_headers(vol1_tok)
        )
    ).status_code == 403
    mark_ok = await api_client.patch(
        f"/api/notifications/{first_id}/read", headers=auth_headers(donor_tok)
    )
    assert mark_ok.status_code == 200 and mark_ok.json()["is_read"] is True


async def test_food_safety_timezones_and_deadline_enforcement(api_client, test_db):
    _, donor_tok = await create_user_and_token(
        api_client, test_db, full_name="Safety Donor", email="sd@example.com", role="donor"
    )
    _, ngo_tok = await create_user_and_token(
        api_client, test_db, full_name="Safety NGO", email="sn@example.com", role="ngo"
    )

    now = datetime.now(timezone.utc)
    ist = timezone(timedelta(hours=5, minutes=30))
    edt = timezone(timedelta(hours=-4))

    # Missing safety_confirmed -> 422
    no_safety = await api_client.post(
        "/api/donor/donations",
        headers=auth_headers(donor_tok),
        json={
            "food_name": "Salad",
            "food_category": "Fresh Produce",
            "description": "Cut fruits",
            "quantity": 5,
            "quantity_unit": "kg",
            "preparation_time": (now - timedelta(hours=1)).isoformat(),
            "packing_time": (now - timedelta(minutes=30)).isoformat(),
            "collection_deadline": (now + timedelta(hours=3)).isoformat(),
            "pickup_address": "10 Main",
        },
    )
    assert no_safety.status_code == 422

    # Packing < preparation -> 422
    bad_tl = await api_client.post(
        "/api/donor/donations",
        headers=auth_headers(donor_tok),
        json={
            "food_name": "Salad",
            "food_category": "Fresh Produce",
            "description": "Cut fruits",
            "quantity": 5,
            "quantity_unit": "kg",
            "preparation_time": (now - timedelta(minutes=10)).isoformat(),
            "packing_time": (now - timedelta(hours=1)).isoformat(),
            "collection_deadline": (now + timedelta(hours=3)).isoformat(),
            "pickup_address": "10 Main",
            "safety_confirmed": True,
        },
    )
    assert bad_tl.status_code == 422

    # Mixed timezone offsets (+05:30 & -04:00) accepted and stored accurately in UTC
    fut_ist = (now + timedelta(hours=3)).astimezone(ist).isoformat()
    ok = await api_client.post(
        "/api/donor/donations",
        headers=auth_headers(donor_tok),
        json={
            "food_name": "TZ Meals",
            "food_category": "Cooked Meals",
            "description": "Hygienic",
            "quantity": 10,
            "quantity_unit": "meals",
            "preparation_time": (now - timedelta(hours=2)).astimezone(ist).isoformat(),
            "packing_time": (now - timedelta(minutes=30)).astimezone(edt).isoformat(),
            "collection_deadline": fut_ist,
            "pickup_address": "10 Main",
            "safety_confirmed": True,
        },
    )
    assert ok.status_code == 201
    don_id = ok.json()["id"]

    # Expire the deadline directly in MongoDB -> all subsequent actions blocked with 409 / 404
    await test_db[DONATIONS_COLLECTION].update_one(
        {"_id": ObjectId(don_id)},
        {"$set": {"collection_deadline": now - timedelta(minutes=2)}},
    )
    assert (
        await api_client.get(
            f"/api/ngo/donations/{don_id}", headers=auth_headers(ngo_tok)
        )
    ).status_code == 404
    assert (
        await api_client.post(
            "/api/ngo/requests",
            headers=auth_headers(ngo_tok),
            json={"donation_id": don_id, "request_message": "Late"},
        )
    ).status_code == 409
    assert (
        await api_client.patch(
            f"/api/donor/donations/{don_id}/cancel", headers=auth_headers(donor_tok)
        )
    ).status_code == 409
