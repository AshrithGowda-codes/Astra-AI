from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class SchemeBase(BaseModel):
    id: str
    name: str
    short_description: Optional[str] = None
    description: str
    benefits: str
    eligibility: str
    applicable_crops: Optional[str] = None
    applicable_states: Optional[str] = None
    categories: Optional[str] = None
    application_process: Optional[str] = None
    documents: Optional[str] = None
    official_portal: str
    source_name: str
    source_url: str
    last_verified: Optional[str] = None
    status: str

class SchemeResponse(SchemeBase):
    match_reason: Optional[str] = None
    
    class Config:
        from_attributes = True

class SchemeAssistantResponse(BaseModel):
    eligible_schemes: List[SchemeResponse]
    all_schemes: List[SchemeResponse]
    disclaimer: str
