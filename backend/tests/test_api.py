import pytest
from app.models.user import UserRole

def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "Welcome to ASTRA AI API"}

def test_user_registration(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "testfarmer@example.com",
            "password": "strongpassword123",
            "full_name": "Test Farmer",
            "role": "farmer"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "testfarmer@example.com"
    assert "id" in data["user"]

def test_user_login(client):
    # Register first
    client.post(
        "/api/auth/register",
        json={
            "email": "loginuser@example.com",
            "password": "strongpassword123",
            "full_name": "Login User",
            "role": "farmer"
        }
    )
    
    # Login
    response = client.post(
        "/api/auth/login",
        json={
            "email": "loginuser@example.com",
            "password": "strongpassword123"
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["role"] == "farmer"

def test_protected_route_without_token(client):
    response = client.get("/api/profile/me")
    assert response.status_code == 401
