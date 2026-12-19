from sqlalchemy import Column, Integer, String, Float, Date, DateTime, Enum, Index, UniqueConstraint
from sqlalchemy.sql import func
from app.core.database import Base
from app.models.profile import CropEnum

class MarketPrice(Base):
    __tablename__ = "market_prices"

    id = Column(Integer, primary_key=True, index=True)
    crop_type = Column(Enum(CropEnum), nullable=False, index=True)
    market_name = Column(String(255), nullable=False, index=True)
    state = Column(String(100), nullable=False)
    district = Column(String(100), nullable=False)
    price_date = Column(Date, nullable=False, index=True)
    min_price = Column(Float, nullable=True)
    max_price = Column(Float, nullable=True)
    modal_price = Column(Float, nullable=False)
    variety = Column(String(255), nullable=True)
    unit = Column(String(50), nullable=True)
    
    source = Column(String(255), nullable=True, default="AgMARKNET / data.gov.in")
    source_url = Column(String(500), nullable=True, default="")
    retrieved_at = Column(DateTime, nullable=True, default=func.now())

    __table_args__ = (
        UniqueConstraint('market_name', 'crop_type', 'price_date', 'variety', name='uq_market_crop_date_variety'),
        Index('ix_market_prices_crop_district', 'crop_type', 'district'),
    )
