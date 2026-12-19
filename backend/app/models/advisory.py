from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Enum, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base
from app.models.profile import CropEnum, LanguageEnum

class AdvisoryHistory(Base):
    __tablename__ = "advisory_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    crop_type = Column(Enum(CropEnum), nullable=False)
    language = Column(Enum(LanguageEnum), nullable=False)
    irrigation_advice = Column(Text, nullable=True)
    fertilizer_advice = Column(Text, nullable=True)
    pest_control_advice = Column(Text, nullable=True)
    harvesting_advice = Column(Text, nullable=True)
    is_personalized = Column(Boolean, default=False)
    disclaimer = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", backref="advisories")
