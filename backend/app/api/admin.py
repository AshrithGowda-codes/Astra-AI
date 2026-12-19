from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from app.api import deps
from app.models.user import User, UserRole
from app.models.marketplace import CropListing, ListingStatus
from app.models.detection import DetectionHistory
from app.models.scheme import GovernmentScheme
from app.schemas.admin import AdminStatsResponse, SystemStatus, UserSummary

router = APIRouter()

def verify_admin(current_user: User = Depends(deps.get_current_active_user)):
    if current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Admin privileges required")
    return current_user

@router.get("/stats", response_model=AdminStatsResponse)
def get_admin_stats(
    db: Session = Depends(deps.get_db),
    admin_user: User = Depends(verify_admin)
):
    # Calculate factual stats - no fabrication
    total_users = db.query(func.count(User.id)).scalar() or 0
    total_farmers = db.query(func.count(User.id)).filter(User.role == UserRole.farmer).scalar() or 0
    total_buyers = db.query(func.count(User.id)).filter(User.role == UserRole.buyer).scalar() or 0
    
    total_listings = db.query(func.count(CropListing.id)).scalar() or 0
    total_active_listings = db.query(func.count(CropListing.id)).filter(CropListing.status == ListingStatus.active).scalar() or 0
    
    total_scans = db.query(func.count(DetectionHistory.id)).scalar() or 0
    total_schemes = db.query(func.count(GovernmentScheme.id)).scalar() or 0
    
    # Verify DB status actively
    try:
        db.execute("SELECT 1")
        db_status = True
        api_state = "Online"
    except Exception:
        db_status = False
        api_state = "Degraded"

    sys_status = SystemStatus(
        database_connected=db_status,
        api_status=api_state,
        last_checked=datetime.utcnow()
    )

    return AdminStatsResponse(
        total_users=total_users,
        total_farmers=total_farmers,
        total_buyers=total_buyers,
        total_listings=total_listings,
        total_active_listings=total_active_listings,
        total_disease_scans=total_scans,
        total_schemes=total_schemes,
        system_status=sys_status
    )

@router.get("/users", response_model=list[UserSummary])
def get_users_list(
    role: str = None,
    db: Session = Depends(deps.get_db),
    admin_user: User = Depends(verify_admin)
):
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
        
    users = query.order_by(User.id.desc()).all()
    return users
