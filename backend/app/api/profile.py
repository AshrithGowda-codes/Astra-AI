from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.api import deps
from app.models.user import User, UserRole
from app.models.profile import FarmerProfile, BuyerProfile
from app.schemas.profile import (
    ProfileCreate, ProfileUpdate, ProfileResponse,
    BuyerProfileCreate, BuyerProfileUpdate, BuyerProfileResponse
)

router = APIRouter()

def ensure_farmer(user: User):
    if user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Only farmers can access this resource")

def ensure_buyer(user: User):
    if user.role != UserRole.buyer:
        raise HTTPException(status_code=403, detail="Only buyers can access this resource")

@router.post("/me", response_model=ProfileResponse)
def create_profile(
    *,
    db: Session = Depends(deps.get_db),
    profile_in: ProfileCreate,
    current_user: User = Depends(deps.get_current_active_user),
):
    ensure_farmer(current_user)
    
    existing_profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    if existing_profile:
        raise HTTPException(status_code=400, detail="Profile already exists. Use PUT to update.")
        
    profile = FarmerProfile(
        user_id=current_user.id,
        **profile_in.model_dump()
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile

@router.get("/me", response_model=ProfileResponse)
def get_profile(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    ensure_farmer(current_user)
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    setattr(profile, 'full_name', current_user.full_name)
    setattr(profile, 'email', current_user.email)
    return profile

@router.put("/me", response_model=ProfileResponse)
def update_profile(
    *,
    db: Session = Depends(deps.get_db),
    profile_in: ProfileUpdate,
    current_user: User = Depends(deps.get_current_active_user),
):
    ensure_farmer(current_user)
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
        
    update_data = profile_in.model_dump(exclude_unset=True)
    
    if "full_name" in update_data:
        current_user.full_name = update_data.pop("full_name")
        db.add(current_user)
        
    for field, value in update_data.items():
        setattr(profile, field, value)
        
    db.add(profile)
    db.commit()
    db.refresh(profile)
    
    setattr(profile, 'full_name', current_user.full_name)
    setattr(profile, 'email', current_user.email)
    return profile

# Buyer Profile Routes

@router.get("/buyer/me", response_model=BuyerProfileResponse)
def get_buyer_profile(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
):
    ensure_buyer(current_user)
    profile = db.query(BuyerProfile).filter(BuyerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Buyer profile not found")
    return profile

@router.post("/buyer/me", response_model=BuyerProfileResponse)
def create_buyer_profile(
    *,
    db: Session = Depends(deps.get_db),
    profile_in: BuyerProfileCreate,
    current_user: User = Depends(deps.get_current_active_user),
):
    ensure_buyer(current_user)
    
    existing_profile = db.query(BuyerProfile).filter(BuyerProfile.user_id == current_user.id).first()
    if existing_profile:
        raise HTTPException(status_code=400, detail="Buyer profile already exists. Use PUT to update.")
        
    profile = BuyerProfile(
        user_id=current_user.id,
        **profile_in.model_dump()
    )
    db.add(profile)
    try:
        db.commit()
        db.refresh(profile)
    except IntegrityError as e:
        db.rollback()
        if "gst_number" in str(e).lower():
            raise HTTPException(status_code=409, detail="GST number is already registered.")
        raise HTTPException(status_code=400, detail="Database integrity error.")
    
    return profile

@router.put("/buyer/me", response_model=BuyerProfileResponse)
def update_buyer_profile(
    *,
    db: Session = Depends(deps.get_db),
    profile_in: BuyerProfileUpdate,
    current_user: User = Depends(deps.get_current_active_user),
):
    ensure_buyer(current_user)
    profile = db.query(BuyerProfile).filter(BuyerProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Buyer profile not found")
        
    update_data = profile_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(profile, field, value)
        
    db.add(profile)
    try:
        db.commit()
        db.refresh(profile)
    except IntegrityError as e:
        db.rollback()
        if "gst_number" in str(e).lower():
            raise HTTPException(status_code=409, detail="GST number is already registered.")
        raise HTTPException(status_code=400, detail="Database integrity error.")
        
    return profile
