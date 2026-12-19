from pydantic import BaseModel, Field
from typing import Optional
from app.models.profile import LanguageEnum, CropEnum

class ProfileBase(BaseModel):
    location: str
    preferred_language: LanguageEnum
    farm_size_acres: float = Field(..., gt=0)
    crop_type: CropEnum
    crop_details: Optional[str] = None
    mobile_number: Optional[str] = None
    state: Optional[str] = None
    address: Optional[str] = None

class ProfileCreate(ProfileBase):
    pass

class ProfileUpdate(ProfileBase):
    full_name: Optional[str] = None

class ProfileResponse(ProfileBase):
    id: int
    user_id: int
    full_name: Optional[str] = None
    email: Optional[str] = None

    class Config:
        from_attributes = True

class BuyerProfileBase(BaseModel):
    organization_name: str
    gst_number: Optional[str] = None
    delivery_address: str
    contact_phone: Optional[str] = None

class BuyerProfileCreate(BuyerProfileBase):
    pass

class BuyerProfileUpdate(BaseModel):
    organization_name: Optional[str] = None
    gst_number: Optional[str] = None
    delivery_address: Optional[str] = None
    contact_phone: Optional[str] = None

class BuyerProfileResponse(BuyerProfileBase):
    id: int
    user_id: int

    class Config:
        from_attributes = True

