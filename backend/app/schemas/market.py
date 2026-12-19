from pydantic import BaseModel
from datetime import date
from typing import Optional, List
from app.models.profile import CropEnum

class MarketPriceBase(BaseModel):
    crop_type: CropEnum
    market_name: str
    state: str
    district: str
    price_date: date
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    modal_price: float
    variety: Optional[str] = None
    unit: Optional[str] = None

class MarketPriceResponse(MarketPriceBase):
    id: int

    class Config:
        from_attributes = True

class MarketTrendResponse(BaseModel):
    date: date
    price: float
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    variety: Optional[str] = None
    unit: Optional[str] = None
    is_predicted: bool

class MarketAnalysisResponse(BaseModel):
    crop: str
    market: str
    current_price: Optional[float]
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    variety: Optional[str] = None
    unit: Optional[str] = None
    latest_date: Optional[date] = None
    trends: List[MarketTrendResponse]
    message: str

class MarketComparisonItem(BaseModel):
    market: str
    price: float
    date: date
    trend: Optional[float] = None
    trend_direction: Optional[str] = None

class MarketComparisonResponse(BaseModel):
    crop: str
    state: str
    comparisons: List[MarketComparisonItem]
