from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from app.models.profile import CropEnum
from app.models.marketplace import ListingStatus, EnquiryStatus

# Listing Schemas
class ListingBase(BaseModel):
    crop_type: str
    variety: str = "Common"
    quantity: float = Field(..., gt=0)
    unit: str = "Quintals"
    location: str
    asking_price: float = Field(..., gt=0)
    delivery_charge_payer: str = "FARMER"
    description: Optional[str] = None
    image_url: Optional[str] = None
    status: ListingStatus = ListingStatus.active

class ListingCreate(ListingBase):
    pass

class ListingUpdate(BaseModel):
    quantity: Optional[float] = None
    asking_price: Optional[float] = None
    description: Optional[str] = None
    status: Optional[ListingStatus] = None

class ListingResponse(ListingBase):
    id: int
    farmer_id: int
    farmer_name: Optional[str] = None
    farmer_phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Enquiry Schemas
class EnquiryBase(BaseModel):
    message: str
    quantity: Optional[float] = None
    proposed_price: Optional[float] = None

class EnquiryCreate(EnquiryBase):
    listing_id: int

class EnquiryResponse(EnquiryBase):
    farmer_name: Optional[str] = None
    farmer_id: Optional[int] = None
    messages: Optional[List["EnquiryMessageResponse"]] = []
    buyer_phone: Optional[str] = None
    farmer_phone: Optional[str] = None
    buyer_location: Optional[str] = None
    farmer_location: Optional[str] = None
    id: int
    listing_id: int
    listing_crop: Optional[str] = None
    listing_quantity: Optional[float] = None
    listing_asking_price: Optional[float] = None
    listing_delivery_charge_payer: Optional[str] = None
    buyer_id: int
    buyer_name: Optional[str] = None
    status: EnquiryStatus
    created_at: datetime

    class Config:
        from_attributes = True

class EnquiryMessageBase(BaseModel):
    message: str

class EnquiryMessageCreate(EnquiryMessageBase):
    pass

class EnquiryMessageResponse(EnquiryMessageBase):
    id: int
    enquiry_id: int
    sender_id: int
    created_at: datetime
    sender_role: Optional[str] = None
    sender_name: Optional[str] = None

    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class SavedFarmerResponse(BaseModel):
    id: int
    farmer_id: int
    farmer_name: str
    location: str
    primary_crop: Optional[str] = "Arecanut"
    mobile_number: Optional[str] = None
    rating: float = 4.8
    verified: bool = True
    active_listings_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True