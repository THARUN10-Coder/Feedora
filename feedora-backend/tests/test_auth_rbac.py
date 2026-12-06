from datetime import timedelta

import pytest

from app.utils.security import create_access_token
from tests.conftest import auth_headers, create_user_and_token


async def test_public_registration_and_admin_block(api_client):
    for role in ("donor", "ngo", "volunteer"):
        res = await api_client.post(
            "/api/auth/register",
            json={
                "full_name": f"Test {role}",
                "email": f"REG_{role}@Example.COM",
                "password": "Password123",
                "phone": "9876543210",
                "role": role,
            },
        )
        assert res.status_code == 201, res.text
        body = res.json()
        assert body["email"] == f"reg_{role}@example.com"
        assert body["role"] == role
        assert "hashed_password" not in body

    # Duplicate email -> 409 (unique index + pre-check)
    dup = await api_client.post(
        "/api/auth/register",
        json={
            "full_name": "Dup Donor",
            "email": "reg_donor@example.com",
            "password": "Password123",
            "phone": "9876543210",
            "role": "donor",
        },
    )
    assert dup.status_code == 409

    # Public admin registration blocked -> 403
    adm = await api_client.post(
        "/api/auth/register",
        json={
            "full_name": "Evil Admin",
            "email": "adminreg@example.com",
            "password": "Password123",
            "phone": "9876543210",
            "role": "admin",
        },
    )
    assert adm.status_code == 403


async def test_login_invalid_credentials_and_inactive_block(api_client, test_db):
    await create_user_and_token(
        api_client,
        test_db,
        full_name="Active User",
        email="active@example.com",
        role="donor",
        is_active=True,
    )
    await create_user_and_token(
        api_client,
        test_db,
        full_name="Inactive User",
        email="inactive@example.com",
        role="donor",
        is_active=False,
    )

    bad_pw = await api_client.post(
        "/api/auth/login",
        json={"email": "active@example.com", "password": "WrongPassword!"},
    )
    assert bad_pw.status_code == 401

    bad_email = await api_client.post(
        "/api/auth/login",
        json={"email": "missing@example.com", "password": "Password123"},
    )
    assert bad_email.status_code == 401

    inactive_login = await api_client.post(
        "/api/auth/login",
        json={"email": "inactive@example.com", "password": "Password123"},
    )
    assert inactive_login.status_code == 403


async def test_jwt_expiration_invalid_token_and_profile_protection(api_client, test_db):
    user, token = await create_user_and_token(
        api_client,
        test_db,
        full_name="Profile Donor",
        email="profile@example.com",
        role="donor",
    )

    # Expired token -> 401
    expired_token, _ = create_access_token(
        subject=user["id"],
        role="donor",
        expires_delta=timedelta(seconds=-10),
    )
    exp_res = await api_client.get(
        "/api/auth/me", headers=auth_headers(expired_token)
    )
    assert exp_res.status_code == 401

    # Malformed token -> 401
    bad_res = await api_client.get(
        "/api/auth/me", headers=auth_headers("not.a.jwt.token")
    )
    assert bad_res.status_code == 401

    # Attempt role escalation via profile update -> 422
    esc_res = await api_client.patch(
        "/api/auth/me",
        headers=auth_headers(token),
        json={"full_name": "New Name", "role": "admin"},
    )
    assert esc_res.status_code == 422

    # Valid profile update preserves role and updates fields
    ok_res = await api_client.patch(
        "/api/auth/me",
        headers=auth_headers(token),
        json={"full_name": "Updated Donor", "address": "99 Park Ave"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["full_name"] == "Updated Donor"
    assert ok_res.json()["role"] == "donor"


@pytest.mark.parametrize(
    ("role", "allowed_path"),
    [
        ("donor", "/api/donor/access"),
        ("ngo", "/api/ngo/access"),
        ("volunteer", "/api/volunteer/access"),
        ("admin", "/api/admin/access"),
    ],
)
async def test_rbac_access_matrix(api_client, test_db, role, allowed_path):
    _, tok = await create_user_and_token(
        api_client,
        test_db,
        full_name=f"{role} User",
        email=f"{role}_rbac@example.com",
        role=role,
    )
    all_paths = [
        "/api/donor/access",
        "/api/ngo/access",
        "/api/volunteer/access",
        "/api/admin/access",
    ]

    for path in all_paths:
        unauth = await api_client.get(path)
        assert unauth.status_code == 401

        res = await api_client.get(path, headers=auth_headers(tok))
        if path == allowed_path:
            assert res.status_code == 200
            assert res.json()["role"] == role
        else:
            assert res.status_code == 403
