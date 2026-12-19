from sqlalchemy import Column, Integer, String, Float, Text, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.user import User
import enum

class LanguageEnum(str, enum.Enum):
    english = "English"
    kannada = "Kannada"

class CropEnum(str, enum.Enum):
    arecanut = "Arecanut"
    paddy = "Paddy"
    both = "Both"

class FarmerProfile(Base):
    __tablename__ = "farmer_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    location = Column(String(255), nullable=False)
    preferred_language = Column(Enum(LanguageEnum), default=LanguageEnum.english)
    farm_size_acres = Column(Float, nullable=False)
    crop_type = Column(Enum(CropEnum), nullable=False)
    crop_details = Column(Text, nullable=True)
    mobile_number = Column(String(20), nullable=True)
    state = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)

    user = relationship("User", backref="farmer_profile")

class BuyerProfile(Base):
    __tablename__ = 'buyer_profiles'

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    organization_name = Column(String(255), nullable=False)
    gst_number = Column(String(15), unique=True, nullable=True)
    delivery_address = Column(Text, nullable=False)
    contact_phone = Column(String(20), nullable=True)

    user = relationship('User', backref='buyer_profile')

