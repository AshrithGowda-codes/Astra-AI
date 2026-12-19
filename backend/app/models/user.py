from sqlalchemy import Column, Integer, String, Boolean, Enum
from app.core.database import Base
import enum

class UserRole(str, enum.Enum):
    farmer = "farmer"
    buyer = "buyer"
    admin = "admin"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=True) # Nullable for OAuth
    full_name = Column(String(100))
    role = Column(Enum(UserRole), default=UserRole.farmer, nullable=False)
    is_active = Column(Boolean, default=True)
    google_id = Column(String(100), unique=True, index=True, nullable=True)
