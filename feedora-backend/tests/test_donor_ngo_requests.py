import asyncio
from datetime import datetime, timedelta, timezone

from bson import ObjectId

from app.models.donation import DONATIONS_COLLECTION, DonationModel
from tests.conftest import auth_headers, create_user_and_token, default_timelines


async def test_donor_crud_ownership_and_status_locks(api_client, test_db):
    d1_user, d1_tok = await create_user_and_token(
        api_client, test_db, full_name="Donor One", email="d1@example.com", role="donor"
    )
    _, d2_tok = await create_user_and_token(
        api_client, test_db, full_name="Donor Two", email="d2@example.com", role="donor"
    )
    _, ngo_tok = await create_user_and_token(
        api_client, test_db, full_name="NGO One", email="ngo1@example.com", role="ngo"
    )

    tl = default_timelines(4.0)
    payload = {
        "food_name": "Steamed Rice",
        "food_category": "Cooked Meals",
        "description": "Fresh sealed trays",
        "quantity": 12,
        "quantity_unit": "kg",
        **tl,
        "pickup_address": "12 MG Road",
        "safety_confirmed": True,
    }

    # Spoof donor_id blocked -> 422
    spoof = await api_client.post(
        "/api/donor/donations",
        headers=auth_headers(d1_tok),
        json={**payload, "donor_id": str(ObjectId())},
    )
    assert spoof.status_code == 422

    # NGO cannot create donor donation -> 403
    ngo_create = await api_client.post(
        "/api/donor/donations", headers=auth_headers(ngo_tok), json=payload
    )
    assert ngo_create.status_code == 403

    # Create donation -> 201
    created = await api_client.post(
        "/api/donor/donations", headers=auth_headers(d1_tok), json=payload
    )
    assert created.status_code == 201, created.text
    don = created.json()
    assert don["donor_id"] == d1_user["id"]
    assert don["status"] == "available"

    # Cross-donor access blocked -> 403
    assert (
        await api_client.get(
            f"/api/donor/donations/{don['id']}", headers=auth_headers(d2_tok)
        )
    ).status_code == 403
    assert (
        await api_client.patch(
            f"/api/donor/donations/{don['id']}",
            headers=auth_headers(d2_tok),
            json={"quantity": 5},
        )
    ).status_code == 403
    assert (
        await api_client.patch(
            f"/api/donor/donations/{don['id']}/cancel",
            headers=auth_headers(d2_tok),
        )
    ).status_code == 403

    # Donor updates eligible donation -> 200
    upd = await api_client.patch(
        f"/api/donor/donations/{don['id']}",
        headers=auth_headers(d1_tok),
        json={"quantity": 18, "food_name": "Jeera Rice"},
    )
    assert upd.status_code == 200
    assert upd.json()["quantity"] == 18

    # Cancel donation -> 200, subsequent edits blocked -> 409
    can = await api_client.patch(
        f"/api/donor/donations/{don['id']}/cancel", headers=auth_headers(d1_tok)
    )
    assert can.status_code == 200
    assert can.json()["status"] == "cancelled"

    locked = await api_client.patch(
        f"/api/donor/donations/{don['id']}",
        headers=auth_headers(d1_tok),
        json={"quantity": 10},
    )
    assert locked.status_code == 409


async def test_ngo_browse_search_filter_sort_pagination_and_no_pii(api_client, test_db):
    donor, _ = await create_user_and_token(
        api_client, test_db, full_name="Donor B", email="donb@example.com", role="donor"
    )
    _, ngo_tok = await create_user_and_token(
        api_client, test_db, full_name="NGO B", email="ngob@example.com", role="ngo"
    )

    now = datetime.now(timezone.utc)
    donor_oid = ObjectId(donor["id"])
    docs = [
        DonationModel(
            donor_id=donor_oid,
            food_name="Urgent Pulao",
            food_category="Cooked Meals",
            description="Warm lunch",
            quantity=10,
            quantity_unit="kg",
            preparation_time=now - timedelta(hours=1),
            packing_time=now - timedelta(minutes=30),
            collection_deadline=now + timedelta(hours=1),
            pickup_address="Indiranagar, Bengaluru",
            location={"latitude": 12.9716, "longitude": 77.5946},
            status="available",
        ).to_mongo(),
        DonationModel(
            donor_id=donor_oid,
            food_name="Fresh Bread [50%]",
            food_category="Bakery & Bread",
            description="Bakery loaves",
            quantity=25,
            quantity_unit="boxes",
            preparation_time=now - timedelta(hours=1),
            packing_time=now - timedelta(minutes=30),
            collection_deadline=now + timedelta(hours=4),
            pickup_address="Koramangala",
            status="available",
        ).to_mongo(),
        DonationModel(
            donor_id=donor_oid,
            food_name="Already Requested Food",
            food_category="Cooked Meals",
            description="Not available",
            quantity=10,
            quantity_unit="kg",
            preparation_time=now - timedelta(hours=1),
            packing_time=now - timedelta(minutes=30),
            collection_deadline=now + timedelta(hours=2),
            pickup_address="MG Road",
            status="requested",
        ).to_mongo(),
        DonationModel(
            donor_id=donor_oid,
            food_name="Expired Meals",
            food_category="Cooked Meals",
            description="Expired",
            quantity=10,
            quantity_unit="kg",
            preparation_time=now - timedelta(hours=4),
            packing_time=now - timedelta(hours=3),
            collection_deadline=now - timedelta(minutes=5),
            pickup_address="MG Road",
            status="available",
        ).to_mongo(),
    ]
    for doc in docs:
        await test_db[DONATIONS_COLLECTION].insert_one(doc)

    # Browse returns only 2 active available donations, earliest deadline first, without donor_id
    res = await api_client.get(
        "/api/ngo/donations?page=1&page_size=1", headers=auth_headers(ngo_tok)
    )
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 2
    assert data["total_pages"] == 2
    assert data["has_next"] is True
    assert data["items"][0]["food_name"] == "Urgent Pulao"
    assert "donor_id" not in data["items"][0]
    assert data["items"][0]["location"]["latitude"] == 12.9716

    # Regex special chars in search safely escaped
    regex_res = await api_client.get(
        "/api/ngo/donations?search=[50%]", headers=auth_headers(ngo_tok)
    )
    assert regex_res.status_code == 200
    assert regex_res.json()["total"] == 1
    assert regex_res.json()["items"][0]["food_name"] == "Fresh Bread [50%]"


async def test_request_workflow_duplicates_and_simultaneous_approval(api_client, test_db):
    _, donor1_tok = await create_user_and_token(
        api_client, test_db, full_name="Donor Req", email="dreq1@example.com", role="donor"
    )
    _, donor2_tok = await create_user_and_token(
        api_client, test_db, full_name="Donor Two", email="dreq2@example.com", role="donor"
    )
    _, ngo1_tok = await create_user_and_token(
        api_client,
        test_db,
        full_name="NGO Alpha",
        email="ngo_alpha@example.com",
        role="ngo",
        organization_name="Alpha Trust",
    )
    _, ngo2_tok = await create_user_and_token(
        api_client,
        test_db,
        full_name="NGO Beta",
        email="ngo_beta@example.com",
        role="ngo",
        organization_name="Beta Trust",
    )

    c_res = await api_client.post(
        "/api/donor/donations",
        headers=auth_headers(donor1_tok),
        json={
            "food_name": "Bulk Millet Meals",
            "food_category": "Cooked Meals",
            "description": "Ready for pickup",
            "quantity": 30,
            "quantity_unit": "meals",
            **default_timelines(4.0),
            "pickup_address": "14 Residency Road",
            "safety_confirmed": True,
        },
    )
    assert c_res.status_code == 201
    don_id = c_res.json()["id"]

    # NGO 1 & NGO 2 submit requests; duplicate from NGO 1 -> 409
    r1 = await api_client.post(
        "/api/ngo/requests",
        headers=auth_headers(ngo1_tok),
        json={"donation_id": don_id, "request_message": "Alpha ready"},
    )
    assert r1.status_code == 201
    dup = await api_client.post(
        "/api/ngo/requests",
        headers=auth_headers(ngo1_tok),
        json={"donation_id": don_id, "request_message": "Duplicate"},
    )
    assert dup.status_code == 409

    r2 = await api_client.post(
        "/api/ngo/requests",
        headers=auth_headers(ngo2_tok),
        json={"donation_id": don_id, "request_message": "Beta ready"},
    )
    assert r2.status_code == 201

    req1_id = r1.json()["id"]
    req2_id = r2.json()["id"]

    # Other donor cannot approve -> 403
    assert (
        await api_client.patch(
            f"/api/donor/requests/{req1_id}/approve", headers=auth_headers(donor2_tok)
        )
    ).status_code == 403

    # Simultaneous approval attempts on real MongoDB: strictly ONE wins (200), ONE gets 409
    resp_a, resp_b = await asyncio.gather(
        api_client.patch(
            f"/api/donor/requests/{req1_id}/approve", headers=auth_headers(donor1_tok)
        ),
        api_client.patch(
            f"/api/donor/requests/{req2_id}/approve", headers=auth_headers(donor1_tok)
        ),
    )
    statuses = sorted([resp_a.status_code, resp_b.status_code])
    assert statuses == [200, 409], (resp_a.text, resp_b.text)

    # Confirm final state in donor's received requests list: 1 approved, 1 rejected
    reqs_list = await api_client.get(
        f"/api/donor/donations/{don_id}/requests", headers=auth_headers(donor1_tok)
    )
    assert reqs_list.status_code == 200
    final_statuses = sorted(item["status"] for item in reqs_list.json())
    assert final_statuses == ["approved", "rejected"]
