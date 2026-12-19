from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models.chat import SenderRole

class ChatMessageBase(BaseModel):
    role: SenderRole
    content: str

class ChatMessageCreate(BaseModel):
    message: str

class ChatMessageResponse(ChatMessageBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class ChatHistoryResponse(BaseModel):
    messages: List[ChatMessageResponse]
    is_model_configured: bool
    is_rag_configured: bool

class ChatAPIResponse(BaseModel):
    response: str
    language: str
    source: str
    status: str
