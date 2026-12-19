from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class SystemStatus(BaseModel):
    database_connected: bool
    api_status: str
    last_checked: datetime

class AdminStatsResponse(BaseModel):
    total_users: int
    total_farmers: int
    total_buyers: int
    total_listings: int
    total_active_listings: int
    total_disease_scans: int
    total_schemes: int
    system_status: SystemStatus

class UserSummary(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    is_active: bool
    class Config:
        from_attributes = True
