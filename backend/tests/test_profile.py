import pytest

def get_auth_token(client, email, password, role="buyer"):
    # Register
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": password,
            "full_name": f"Test {role}",
            "role": role
        }
    )
    return response.json().get("access_token")

def test_buyer_profile_unauthenticated(client):
    response = client.get("/api/profile/buyer/me")
    assert response.status_code == 401

def test_buyer_profile_non_buyer(client):
    token = get_auth_token(client, "farmer_prof@example.com", "pass123", role="farmer")
    response = client.get("/api/profile/buyer/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 403
    assert "Only buyers can access" in response.json()["detail"]

def test_create_buyer_profile(client):
    token = get_auth_token(client, "buyer1@example.com", "pass123", role="buyer")
    
    # Check not found first
    resp = client.get("/api/profile/buyer/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 404

    # Create
    payload = {
        "organization_name": "Buyer 1 Corp",
        "gst_number": "GST123",
        "delivery_address": "123 Main St",
        "contact_phone": "9998887776"
    }
    resp = client.post("/api/profile/buyer/me", json=payload, headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["organization_name"] == "Buyer 1 Corp"
    assert data["gst_number"] == "GST123"
    
    # Retrieve
    resp = client.get("/api/profile/buyer/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["organization_name"] == "Buyer 1 Corp"

def test_duplicate_buyer_profile_prevented(client):
    token = get_auth_token(client, "buyer2@example.com", "pass123", role="buyer")
    payload = {
        "organization_name": "Buyer 2 Corp",
        "delivery_address": "456 Side St"
    }
    # First create
    resp1 = client.post("/api/profile/buyer/me", json=payload, headers={"Authorization": f"Bearer {token}"})
    assert resp1.status_code == 200

    # Second create attempts should fail with 400
    resp2 = client.post("/api/profile/buyer/me", json=payload, headers={"Authorization": f"Bearer {token}"})
    assert resp2.status_code == 400
    assert "already exists" in resp2.json()["detail"]

def test_update_buyer_profile(client):
    token = get_auth_token(client, "buyer3@example.com", "pass123", role="buyer")
    
    # Update before create should 404
    resp = client.put("/api/profile/buyer/me", json={"organization_name": "New"}, headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 404

    # Create
    payload = {
        "organization_name": "Buyer 3",
        "delivery_address": "Address 3"
    }
    client.post("/api/profile/buyer/me", json=payload, headers={"Authorization": f"Bearer {token}"})

    # Update
    resp = client.put("/api/profile/buyer/me", json={"organization_name": "Buyer 3 Updated"}, headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["organization_name"] == "Buyer 3 Updated"
    assert resp.json()["delivery_address"] == "Address 3"

def test_duplicate_gst_handled(client):
    token1 = get_auth_token(client, "gst1@example.com", "pass123", role="buyer")
    token2 = get_auth_token(client, "gst2@example.com", "pass123", role="buyer")

    # First user sets GST
    client.post("/api/profile/buyer/me", json={
        "organization_name": "Org 1",
        "gst_number": "SAME_GST",
        "delivery_address": "Addr 1"
    }, headers={"Authorization": f"Bearer {token1}"})

    # Second user tries to use same GST
    resp = client.post("/api/profile/buyer/me", json={
        "organization_name": "Org 2",
        "gst_number": "SAME_GST",
        "delivery_address": "Addr 2"
    }, headers={"Authorization": f"Bearer {token2}"})
    
    assert resp.status_code == 409
    assert "GST number is already registered" in resp.json()["detail"]

def test_invalid_input(client):
    token = get_auth_token(client, "invalid@example.com", "pass123", role="buyer")
    
    # Missing required field 'delivery_address'
    payload = {
        "organization_name": "Org"
    }
    resp = client.post("/api/profile/buyer/me", json=payload, headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 422 # Unprocessable Entity from Pydantic
