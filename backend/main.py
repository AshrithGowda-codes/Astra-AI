from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.core.database import Base, engine

# Ensure tables are created
Base.metadata.create_all(bind=engine)

# Ensure upload directory exists
os.makedirs("uploads", exist_ok=True)
os.makedirs("uploads/detection", exist_ok=True)
os.makedirs("uploads/marketplace", exist_ok=True)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="ASTRA AI - Precision Agriculture & Intelligent Decision Support System Backend"
)

# CORS Middleware
origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "*"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
from app.api.auth import router as auth_router
from app.api.profile import router as profile_router
from app.api.detection import router as detection_router
from app.api.market import router as market_router
from app.api.advisory import router as advisory_router
from app.api.scheme import router as scheme_router
from app.api.marketplace import router as marketplace_router
from app.api.chat import router as chat_router
from app.api.admin import router as admin_router
from app.api.weather import router as weather_router
from app.api.notifications import router as notifications_router

app.include_router(auth_router, prefix="/api/auth", tags=["auth"])
app.include_router(profile_router, prefix="/api/profile", tags=["profile"])
app.include_router(detection_router, prefix="/api/detection", tags=["detection"])
app.include_router(market_router, prefix="/api/market", tags=["market"])
app.include_router(advisory_router, prefix="/api/advisory", tags=["advisory"])
app.include_router(scheme_router, prefix="/api/schemes", tags=["schemes"])
app.include_router(marketplace_router, prefix="/api/marketplace", tags=["marketplace"])
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])
app.include_router(admin_router, prefix="/api/admin", tags=["admin"])
app.include_router(weather_router, prefix="/api/weather", tags=["weather"])
app.include_router(notifications_router, prefix="/api/notifications", tags=["notifications"])

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
def root():
    return {"message": "Welcome to ASTRA AI API"}

@app.get("/health")
def health_check():
    return {"status": "ok"}