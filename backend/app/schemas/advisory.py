from pydantic import BaseModel
from typing import Optional, Any, Dict
from datetime import datetime
from app.models.profile import CropEnum, LanguageEnum

class AdvisoryRequest(BaseModel):
    crop_type: Optional[CropEnum] = None
    language: Optional[LanguageEnum] = None
    disease: Optional[str] = None

class AdvisoryResponse(BaseModel):
    id: Optional[int]
    crop_type: str
    language: str
    irrigation_advice: str
    fertilizer_advice: str
    pest_control_advice: str
    harvesting_advice: str
    is_personalized: bool
    disclaimer: str

    class Config:
        from_attributes = True

class ComprehensiveAdvisoryRequest(BaseModel):
    language: str = "English"
    crop_type: Optional[str] = None
    location: Optional[str] = None
    farm_size: Optional[str] = None
    soil_type: Optional[str] = None
    weather_data: Optional[Dict[str, Any]] = None
    market_data: Optional[Dict[str, Any]] = None
    custom_question: Optional[str] = None
    disease_context: Optional[str] = None
