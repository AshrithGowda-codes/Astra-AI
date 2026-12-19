from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.profile import CropEnum

class DetectionResponse(BaseModel):
    id: Optional[int] = None
    crop_type: str
    prediction: Optional[str] = None  # Original class name
    disease: Optional[str] = None     # Clean user-facing name
    is_healthy: Optional[bool] = None
    confidence: Optional[float] = None
    message: str
    is_model_loaded: bool
    explanation_en: Optional[str] = None
    explanation_kn: Optional[str] = None
    treatment_options: Optional[list] = None
    success: bool = True

    class Config:
        from_attributes = True

class DetectionHistoryResponse(BaseModel):
    id: int
    crop_type: CropEnum
    image_url: str
    prediction: Optional[str]
    confidence: Optional[float]
    created_at: datetime

    class Config:
        from_attributes = True
