from sqlalchemy import Column, Integer, String, Text, DateTime
from datetime import datetime
from app.core.database import Base

class GovernmentScheme(Base):
    __tablename__ = "government_schemes"

    id = Column(String(100), primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    short_description = Column(Text, nullable=True)
    description = Column(Text, nullable=False)
    benefits = Column(Text, nullable=False)
    eligibility = Column(Text, nullable=False)
    applicable_crops = Column(String(255), nullable=True) # JSON stored as string or comma separated
    applicable_states = Column(String(255), nullable=True) # comma separated
    categories = Column(String(255), nullable=True) # e.g. Income Support, Insurance
    application_process = Column(Text, nullable=True)
    documents = Column(Text, nullable=True)
    official_portal = Column(String(255), nullable=False)
    source_name = Column(String(255), nullable=False)
    source_url = Column(String(255), nullable=False)
    last_verified = Column(String(50), nullable=True)
    status = Column(String(50), default="Active")

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
