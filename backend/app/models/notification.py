from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Enum, Boolean, Index
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base
import enum

class NotificationType(str, enum.Enum):
    BUYER_ENQUIRY = "BUYER_ENQUIRY"
    BUYER_REPLY = "BUYER_REPLY"
    ENQUIRY_ACCEPTED = "ENQUIRY_ACCEPTED"
    ENQUIRY_REJECTED = "ENQUIRY_REJECTED"
    MARKET_ALERT = "MARKET_ALERT"
    WEATHER_ALERT = "WEATHER_ALERT"
    DISEASE_ALERT = "DISEASE_ALERT"
    SCHEME_UPDATE = "SCHEME_UPDATE"
    SYSTEM = "SYSTEM"

class Notification(Base):
    __tablename__ = "notifications"
    # Override id, etc. Wait, wait, if the table exists, we add columns? 
    # Let's just create it. Alembic is not used here probably. 
    # But since it says "DO NOT drop existing tables", we'll just extend the Notification class in a new file and remove it from marketplace.py. But how to do database migration?
    # SQLAlchemy create_all() doesn't alter tables. 
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(Enum(NotificationType), default=NotificationType.SYSTEM, nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    reference_type = Column(String(50), nullable=True)
    reference_id = Column(Integer, nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index('ix_notifications_user_id_is_read', 'user_id', 'is_read'),
        Index('ix_notifications_user_id_created_at', 'user_id', 'created_at'),
        {'extend_existing': True}
    )

    user = relationship("User", backref="all_notifications")
