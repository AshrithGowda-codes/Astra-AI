from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey, Enum, Boolean, Index, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base
from app.models.profile import CropEnum
import enum

class ListingStatus(str, enum.Enum):
    active = "Active"
    sold = "Sold"
    inactive = "Inactive"

class CropListing(Base):
    __tablename__ = "crop_listings"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    crop_type = Column(String(100), nullable=False)
    variety = Column(String(100), nullable=False, default="Common")
    quantity = Column(Float, nullable=False)
    unit = Column(String(50), nullable=False, default="Quintals")
    location = Column(String(255), nullable=False)
    asking_price = Column(Float, nullable=False)
    delivery_charge_payer = Column(String(50), nullable=False, default="FARMER")
    description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)
    status = Column(Enum(ListingStatus), default=ListingStatus.active)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    farmer = relationship("User", backref="listings")
    enquiries = relationship("Enquiry", back_populates="listing", cascade="all, delete-orphan")

    __table_args__ = (
        Index('ix_crop_listings_location_crop', 'location', 'crop_type'),
    )

class EnquiryStatus(str, enum.Enum):
    pending = "Pending"
    accepted = "Accepted"
    rejected = "Rejected"
    replied = "Replied"
    completed = "Completed"

class Enquiry(Base):
    __tablename__ = "enquiries"

    id = Column(Integer, primary_key=True, index=True)
    listing_id = Column(Integer, ForeignKey("crop_listings.id", ondelete="CASCADE"), nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    message = Column(Text, nullable=False)
    quantity = Column(Float, nullable=True)
    proposed_price = Column(Float, nullable=True)
    status = Column(Enum(EnquiryStatus), default=EnquiryStatus.pending)
    created_at = Column(DateTime, default=datetime.utcnow)

    listing = relationship("CropListing", back_populates="enquiries")
    buyer = relationship("User", backref="enquiries")

    __table_args__ = (
        UniqueConstraint('listing_id', 'buyer_id', name='uq_buyer_listing_enquiry'),
    )

class EnquiryMessage(Base):
    __tablename__ = "enquiry_messages"
    id = Column(Integer, primary_key=True, index=True)
    enquiry_id = Column(Integer, ForeignKey("enquiries.id", ondelete="CASCADE"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    enquiry = relationship("Enquiry", backref="messages")
    sender = relationship("User")

class SavedFarmer(Base):
    __tablename__ = "saved_farmers"

    id = Column(Integer, primary_key=True, index=True)
    buyer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    farmer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    buyer = relationship("User", foreign_keys=[buyer_id], backref="saved_farmers_rel")
    farmer = relationship("User", foreign_keys=[farmer_id], backref="saved_by_buyers")

    __table_args__ = (
        UniqueConstraint('buyer_id', 'farmer_id', name='uq_buyer_farmer'),
    )