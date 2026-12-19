import pytest
from app.models.marketplace import CropListing, ListingStatus

def get_auth_token(client, email, password, role="buyer"):
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": password,
            "full_name": f"Test {role}",
            "role": role
        }
    )
    data = response.json()
    return data.get("access_token"), data.get("user")

def create_farmer_listing(client, farmer_token):
    res = client.post(
        "/api/marketplace/listings",
        headers={"Authorization": f"Bearer {farmer_token}"},
        json={
            "crop_type": "Arecanut",
            "variety": "Rashii",
            "quantity": 5.0,
            "unit": "quintal",
            "location": "Ujire",
            "asking_price": 50000.0,
            "delivery_charge_payer": "FARMER",
            "description": "High quality arecanut"
        }
    )
    assert res.status_code == 200
    return res.json()["id"]

def test_buyer_submits_enquiry_successfully(client):
    farmer_token, _ = get_auth_token(client, "farmer_submit@example.com", "pass123", role="farmer")
    listing_id = create_farmer_listing(client, farmer_token)
    
    buyer_token, _ = get_auth_token(client, "buyer_submit@example.com", "pass123", role="buyer")
    
    # 1. Valid buyer submits enquiry
    resp = client.post(
        "/api/marketplace/enquiries",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "listing_id": listing_id,
            "quantity": 2.0,
            "proposed_price": 48000.0,
            "message": "Interested in purchasing 2 quintals."
        }
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["listing_id"] == listing_id
    assert data["quantity"] == 2.0
    assert data["proposed_price"] == 48000.0
    assert data["status"] == "Pending"

def test_farmer_cannot_submit_enquiry(client):
    farmer_token1, _ = get_auth_token(client, "farmer1_enq@example.com", "pass123", role="farmer")
    listing_id = create_farmer_listing(client, farmer_token1)
    
    farmer_token2, _ = get_auth_token(client, "farmer2_enq@example.com", "pass123", role="farmer")
    
    # Farmer attempting to submit an enquiry receives 403
    resp = client.post(
        "/api/marketplace/enquiries",
        headers={"Authorization": f"Bearer {farmer_token2}"},
        json={
            "listing_id": listing_id,
            "quantity": 1.0,
            "proposed_price": 40000.0,
            "message": "Farmer enquiry attempt"
        }
    )
    assert resp.status_code == 403
    assert "Only buyers can submit enquiries" in resp.json()["detail"]

def test_unauthenticated_cannot_submit_enquiry(client):
    resp = client.post(
        "/api/marketplace/enquiries",
        json={
            "listing_id": 1,
            "quantity": 1.0,
            "proposed_price": 40000.0,
            "message": "Unauthenticated"
        }
    )
    assert resp.status_code == 401

def test_invalid_quantity_and_price_rejected(client):
    farmer_token, _ = get_auth_token(client, "farmer_val@example.com", "pass123", role="farmer")
    listing_id = create_farmer_listing(client, farmer_token)
    
    buyer_token, _ = get_auth_token(client, "buyer_val@example.com", "pass123", role="buyer")
    
    # Zero or negative quantity
    resp = client.post(
        "/api/marketplace/enquiries",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "listing_id": listing_id,
            "quantity": 0,
            "proposed_price": 50000.0,
            "message": "Zero qty"
        }
    )
    assert resp.status_code == 400
    assert "Quantity must be greater than zero" in resp.json()["detail"]

    # Exceeding available stock (listing has 5.0)
    resp = client.post(
        "/api/marketplace/enquiries",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "listing_id": listing_id,
            "quantity": 10.0,
            "proposed_price": 50000.0,
            "message": "Too much qty"
        }
    )
    assert resp.status_code == 400
    assert "exceeds available stock" in resp.json()["detail"]

    # Negative price
    resp = client.post(
        "/api/marketplace/enquiries",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "listing_id": listing_id,
            "quantity": 2.0,
            "proposed_price": -500.0,
            "message": "Negative price"
        }
    )
    assert resp.status_code == 400
    assert "Proposed price must be greater than zero" in resp.json()["detail"]

def test_enquiry_appears_in_farmer_and_buyer_views(client):
    farmer_token, _ = get_auth_token(client, "farmer_view@example.com", "pass123", role="farmer")
    listing_id = create_farmer_listing(client, farmer_token)
    
    buyer_token, _ = get_auth_token(client, "buyer_view@example.com", "pass123", role="buyer")
    
    # Submit enquiry
    submit_resp = client.post(
        "/api/marketplace/enquiries",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "listing_id": listing_id,
            "quantity": 3.0,
            "proposed_price": 49000.0,
            "message": "Can you ship to Bengaluru?"
        }
    )
    assert submit_resp.status_code == 200
    enq_id = submit_resp.json()["id"]

    # Buyer view
    buyer_enqs = client.get("/api/marketplace/enquiries", headers={"Authorization": f"Bearer {buyer_token}"}).json()
    assert any(e["id"] == enq_id for e in buyer_enqs)
    buyer_enq = next(e for e in buyer_enqs if e["id"] == enq_id)
    assert buyer_enq["status"] == "Pending"
    assert buyer_enq["listing_crop"] == "Arecanut"

    # Farmer view
    farmer_enqs = client.get("/api/marketplace/enquiries", headers={"Authorization": f"Bearer {farmer_token}"}).json()
    assert any(e["id"] == enq_id for e in farmer_enqs)
    farmer_enq = next(e for e in farmer_enqs if e["id"] == enq_id)
    assert farmer_enq["buyer_name"] == "Test buyer"
    assert farmer_enq["quantity"] == 3.0

def test_duplicate_enquiry_prevented(client):
    farmer_token, _ = get_auth_token(client, "farmer_dup@example.com", "pass123", role="farmer")
    listing_id = create_farmer_listing(client, farmer_token)
    
    buyer_token, _ = get_auth_token(client, "buyer_dup@example.com", "pass123", role="buyer")
    
    payload = {
        "listing_id": listing_id,
        "quantity": 1.0,
        "proposed_price": 50000.0,
        "message": "First message"
    }
    resp1 = client.post("/api/marketplace/enquiries", headers={"Authorization": f"Bearer {buyer_token}"}, json=payload)
    assert resp1.status_code == 200
    
    resp2 = client.post("/api/marketplace/enquiries", headers={"Authorization": f"Bearer {buyer_token}"}, json=payload)
    assert resp2.status_code == 400
    assert "already submitted an enquiry" in resp2.json()["detail"]
