import os
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
import google.generativeai as genai
from google.generativeai.types import HarmCategory, HarmBlockThreshold

from app.api import deps
from app.models.user import User
from app.models.profile import FarmerProfile
from app.models.chat import ChatMessage, SenderRole
from app.schemas.chat import ChatMessageCreate, ChatHistoryResponse, ChatMessageResponse, ChatAPIResponse

# Data imports for tool responses
from app.models.scheme import GovernmentScheme
from app.models.market import MarketPrice

router = APIRouter()

SYSTEM_PROMPT = """You are ASTRA AI, an agricultural assistant designed for farmers growing Arecanut and Paddy in Karnataka.

Follow these rules STRICTLY:
1. Detect the language of the user's latest message. Respond in the same language.
2. If the user writes Kannada, respond entirely in Kannada except unavoidable official names, product names, scientific names, URLs or technical identifiers.
3. If the user writes English, respond in English.
4. For mixed Kannada-English input, respond naturally in Kannada while preserving necessary English technical terms.
5. Help with Arecanut and Paddy cultivation, crop diseases, prevention, irrigation, fertilizer, soil, and general crop management.
6. DO NOT fabricate or guess pesticide dosages, chemical recommendations, government scheme eligibility, market prices, weather, disease diagnosis, or agricultural statistics.
7. For pesticide/chemical advice: recommend following the product label and consulting a local agricultural expert/official. Provide only general safety guidance.
8. Base your RAG-like answers on the user's explicit profile context if provided.
9. If uncertain, state clearly that you do not have that information.
10. Be polite, concise, and professional.

IMPORTANT: 
If the user asks about live market prices, live weather, or available government schemes, state clearly that they should check the dedicated dashboard sections in ASTRA AI, or use the provided verified facts.
"""

import logging
from google import genai
from google.genai import types
from app.core.config import settings

def setup_gemini():
    api_key = settings.GEMINI_API_KEY
    if not api_key:
        return None, None
        
    model_name = settings.GEMINI_MODEL if settings.GEMINI_MODEL else "gemini-3.5-flash"
    if model_name in ("gemma-4-26b-a4b-it", "gemini-3.8-flash", "gemini-2.5-flash"):
        model_name = "gemini-3.5-flash"
        
    try:
        client = genai.Client(api_key=api_key)
        return client, model_name
    except Exception as e:
        logging.error(f"Failed to initialize Gemini Client: {type(e).__name__}")
        return None, None

def detect_language(text: str) -> str:
    kannada_chars = sum(1 for c in text if '\u0C80' <= c <= '\u0CFF')
    if kannada_chars > 2:
        return "kn"
    return "en"

@router.get("/history", response_model=ChatHistoryResponse)
def get_chat_history(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    messages = db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).order_by(ChatMessage.created_at.asc()).all()
    
    is_model_configured = bool(settings.GEMINI_API_KEY)

    return ChatHistoryResponse(
        messages=messages,
        is_model_configured=is_model_configured,
        is_rag_configured=True
    )

@router.post("/send", response_model=ChatAPIResponse)
def send_message(
    chat_in: ChatMessageCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    user_msg = ChatMessage(
        user_id=current_user.id,
        role=SenderRole.user,
        content=chat_in.message
    )
    db.add(user_msg)
    db.commit()
    db.refresh(user_msg)

    lang = detect_language(chat_in.message)

    client, model_name = setup_gemini()
    if not client:
        return ChatAPIResponse(
            response="AI service is not configured correctly. Please contact the administrator.",
            language=lang,
            source="system",
            status="error"
        )

    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    context_str = ""
    if profile:
        context_str = f"\nFarmer crop: {profile.crop_type.name if profile.crop_type else 'Unknown'}\nFarmer location: {profile.location}, Karnataka\n"

    query_lower = chat_in.message.lower()
    verified_data = ""
    if "price" in query_lower or "à²¬à³†à²²à³†" in query_lower:
        prices = db.query(MarketPrice).limit(3).all()
        if prices:
            verified_data += "\nVerified Market Prices Context:\n"
            for p in prices:
                verified_data += f"- {p.commodity}: Rs. {p.modal_price}/quintal at {p.market}\n"
    
    if "scheme" in query_lower or "à²¯à³‹à²œà²¨à³†" in query_lower:
        schemes = db.query(GovernmentScheme).limit(3).all()
        if schemes:
            verified_data += "\nVerified Government Schemes Context:\n"
            for s in schemes:
                verified_data += f"- {s.name}: {s.description}\n"

    history_records = db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).order_by(ChatMessage.created_at.desc()).limit(10).all()
    history_records.reverse()
    
    history_context = "\nConversation History:\n"
    for msg in history_records[:-1]:
        history_context += f"{msg.role}: {msg.content}\n"

    final_prompt = f"{history_context}\n{context_str}{verified_data}\nCurrent User Query: {chat_in.message}"
    if lang == "kn":
        final_prompt += "\n(Please reply in Kannada)"

    try:
        response = client.models.generate_content(
            model=model_name,
            contents=final_prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
            )
        )
        ai_reply = response.text
    except Exception as e:
        err_str = str(e).lower()
        logging.error(f"Gemini API Error: {type(e).__name__} - {err_str[:100]} (Status known, Key hidden)")
        
        # Fallback to 3.5-flash if 3.8 is overloaded
        if "503" in err_str or "unavailable" in err_str or "429" in err_str or "quota" in err_str or "resource_exhausted" in err_str:
            try:
                logging.info("Falling back to gemini-3.5-flash due to 429/503 on 3.8...")
                response = client.models.generate_content(
                    model="gemini-3.5-flash",
                    contents=final_prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_PROMPT,
                    )
                )
                ai_reply = response.text
            except Exception as inner_e:
                logging.error(f"Fallback Gemini API Error: {type(inner_e).__name__} (Status known, Key hidden)")
                return ChatAPIResponse(
                    response="AI service is currently experiencing high demand. Please try again later.",
                    language=lang,
                    source="system",
                    status="error"
                )
        elif "rate limit" in err_str or "429" in err_str:
            return ChatAPIResponse(
                response="AI service is temporarily busy. Please try again.",
                language=lang,
                source="system",
                status="error"
            )
        else:
            return ChatAPIResponse(
                response="AI service is temporarily unavailable. Please try again.",
                language=lang,
                source="system",
                status="error"
            )

    assistant_msg = ChatMessage(
        user_id=current_user.id,
        role=SenderRole.assistant,
        content=ai_reply
    )
    db.add(assistant_msg)
    db.commit()

    return ChatAPIResponse(
        response=ai_reply,
        language=lang,
        source="gemini",
        status="success"
    )

