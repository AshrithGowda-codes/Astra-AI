from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User
from app.models.profile import FarmerProfile
from app.models.scheme import GovernmentScheme
from app.schemas.scheme import SchemeAssistantResponse, SchemeResponse
from app.services.government_schemes import SchemeMatchingEngine

router = APIRouter()

@router.get("", response_model=SchemeAssistantResponse)
@router.get("/", response_model=SchemeAssistantResponse, include_in_schema=False)
def get_schemes(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != "farmer":
        raise HTTPException(status_code=403, detail="Only farmers can access schemes")
        
    all_schemes = db.query(GovernmentScheme).filter(GovernmentScheme.status == "Active").all()
    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    
    matched_dicts = SchemeMatchingEngine.match_schemes(all_schemes, profile)
    
    eligible_schemes = []
    for m in matched_dicts:
        eligible_schemes.append(m)
        
    all_schemes_response = []
    for s in all_schemes:
        d = {k: getattr(s, k) for k in s.__table__.columns.keys()}
        all_schemes_response.append(d)

    disclaimer = "ASTRA identifies schemes that may be relevant based on the information in your profile. Final eligibility, benefits, application dates and approval are determined by the respective government department or official portal."
    
    return SchemeAssistantResponse(
        eligible_schemes=eligible_schemes,
        all_schemes=all_schemes_response,
        disclaimer=disclaimer
    )

@router.get("/{scheme_id}", response_model=SchemeResponse)
def get_scheme_details(
    scheme_id: str,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != "farmer":
        raise HTTPException(status_code=403, detail="Only farmers can access schemes")
        
    scheme = db.query(GovernmentScheme).filter(GovernmentScheme.id == scheme_id).first()
    if not scheme:
        raise HTTPException(status_code=404, detail="Scheme not found")
        
    d = {k: getattr(scheme, k) for k in scheme.__table__.columns.keys()}
    return d
