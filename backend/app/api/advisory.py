from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User, UserRole
from app.models.profile import FarmerProfile
from app.models.advisory import AdvisoryHistory
from app.schemas.advisory import AdvisoryRequest, AdvisoryResponse, ComprehensiveAdvisoryRequest
from app.services.llm import call_gemini
from app.core.config import settings

router = APIRouter()
IS_LLM_CONFIGURED = bool(settings.GEMINI_API_KEY)

@router.post("/generate", response_model=AdvisoryResponse)
def generate_advisory(
    request: AdvisoryRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Only farmers can request advisories")

    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    
    crop = request.crop_type or (profile.crop_type if profile else None)
    lang = request.language or (profile.preferred_language if profile else "English")
    
    if not crop:
        raise HTTPException(status_code=400, detail="Crop type is required. Please update your profile.")

    location_text = f" in {profile.location}" if profile else ""
    farm_size = f" for your {profile.farm_size_acres} acre farm" if profile else ""
    
    if IS_LLM_CONFIGURED:
        disease_text = f", specifically focusing on the recently detected disease: {request.disease}." if request.disease else "."
        prompt = (
            f"You are ASTRA AI, an expert agricultural advisor for farmers in Karnataka. "
            f"Provide farming advisory for the crop '{crop}'{location_text}{farm_size}{disease_text} "
            f"Do not invent pesticide dosages, weather observations, or market prices. "
            f"Reply exclusively in {lang}. "
            f"OUTPUT ONLY STRICT JSON in this exact format, with no markdown, no reasoning, and no extra text:\n"
            f'{{"irrigation": "advice here", "fertilizer": "advice here", "pest_control": "advice here", "harvesting": "advice here"}}'
        )
        try:
            response_text = call_gemini(prompt)
            import json
            import re
            
            # Find the first { and last } to extract JSON even if there is surrounding text
            match = re.search(r'\{.*\}', response_text.strip(), re.DOTALL)
            if match:
                clean_json = match.group(0)
                adv_data = json.loads(clean_json)
            else:
                raise ValueError("No JSON object found in response")
                
            irrigation = adv_data.get("irrigation", "Irrigation advice unavailable.")
            fertilizer = adv_data.get("fertilizer", "Fertilizer advice unavailable.")
            pest = adv_data.get("pest_control", "Pest control advice unavailable.")
            harvest = adv_data.get("harvesting", "Harvesting advice unavailable.")
        except Exception as e:
            error_str = str(e)
            user_msg = "Advisory is temporarily unavailable. Please try again later."
            if "429" in error_str or "Quota" in error_str:
                user_msg = "Advisory is currently unavailable due to high demand. Please try again later."
            elif "404" in error_str:
                user_msg = "Advisory model is currently misconfigured or unsupported. Please contact support."
            raise HTTPException(status_code=503, detail=user_msg)
    else:
        if crop.lower() == "arecanut":
            irrigation = f"Arecanut{location_text} requires frequent irrigation."
            fertilizer = f"Apply NPK in split doses{farm_size}."
            pest = "Monitor for Spindle Bug and Koleroga."
            harvest = "Harvest when nuts are fully ripe."
        else:
            irrigation = f"Maintain standing water in Paddy fields{location_text}."
            fertilizer = f"Apply urea in split doses{farm_size}."
            pest = "Monitor for Stem Borer and Blast disease."
            harvest = "Harvest when panicles turn golden yellow."
        if lang.lower() == "kannada":
            irrigation = "[Translation Unavailable]\n" + irrigation
            fertilizer = "[Translation Unavailable]\n" + fertilizer
            pest = "[Translation Unavailable]\n" + pest
            harvest = "[Translation Unavailable]\n" + harvest

    history = AdvisoryHistory(
        user_id=current_user.id,
        crop_type=crop,
        language=lang,
        irrigation_advice=irrigation,
        fertilizer_advice=fertilizer,
        pest_control_advice=pest,
        harvesting_advice=harvest,
        is_personalized=bool(profile),
        disclaimer=""
    )
    
    db.add(history)
    db.commit()
    db.refresh(history)

    return history

from datetime import datetime
import json
import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User, UserRole
from app.models.profile import FarmerProfile
from app.models.advisory import AdvisoryHistory
from app.schemas.advisory import AdvisoryRequest, AdvisoryResponse, ComprehensiveAdvisoryRequest
from app.services.llm import call_gemini
from app.core.config import settings

router = APIRouter()
IS_LLM_CONFIGURED = bool(settings.GEMINI_API_KEY)

def get_fallback_advisory(request, crop, lang):
    is_kannada = lang.lower() == "kannada"
    
    if crop.lower() == "arecanut":
        irr = "ಆರೋಗ್ಯಕರ ಬೆಳವಣಿಗೆಗೆ ಮಣ್ಣಿನ ತೇವಾಂಶವನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಿ." if is_kannada else "Maintain soil moisture for healthy growth."
        fert = "ಶಿಫಾರಸು ಮಾಡಿದಂತೆ NPK ಅನ್ನು ವಿಭಜಿತ ಪ್ರಮಾಣದಲ್ಲಿ ಅನ್ವಯಿಸಿ." if is_kannada else "Apply NPK in split doses as recommended."
        pest = "ಕೀಟಗಳಿಗಾಗಿ ನಿಯಮಿತವಾಗಿ ಪರಿಶೀಲಿಸಿ." if is_kannada else "Check regularly for common pests."
        harv = "ಬಣ್ಣ ಬದಲಾದಾಗ ಕೊಯ್ಲು ಮಾಡಿ." if is_kannada else "Harvest when nuts are fully mature."
        dis = "ಹಳದಿ ಎಲೆ ರೋಗದಂತಹ ರೋಗಲಕ್ಷಣಗಳಿಗಾಗಿ ಗಮನವಿರಲಿ." if is_kannada else "Watch for symptoms like Yellow Leaf Disease."
        wea = "ಹವಾಮಾನ ಬದಲಾವಣೆಗಳಿಗೆ ಅನುಗುಣವಾಗಿ ನೀರಾವರಿ ಹೊಂದಿಸಿ." if is_kannada else "Adjust irrigation based on weather changes."
        grow = "ಬೆಳವಣಿಗೆಯ ಹಂತವನ್ನು ಆಧರಿಸಿ ಆರೈಕೆ ಮಾಡಿ." if is_kannada else "Provide care based on the growth stage."
        title = "ಇಂದಿನ ಕೃಷಿ ಸಲಹೆ" if is_kannada else "Today's Advisory"
        summary = "ಅಡಿಕೆ ಬೆಳೆಗೆ ಸಾಮಾನ್ಯ ಸಲಹೆಗಳು." if is_kannada else "General guidelines for Arecanut cultivation."
        recs = [
            "ಕಾಲಕಾಲಕ್ಕೆ ನೀರು ಒದಗಿಸಿ." if is_kannada else "Ensure timely irrigation.",
            "ರೋಗದ ಲಕ್ಷಣಗಳನ್ನು ಪರಿಶೀಲಿಸಿ." if is_kannada else "Inspect for disease symptoms.",
            "ಸೂಕ್ತ ಸಮಯದಲ್ಲಿ ಗೊಬ್ಬರ ನೀಡಿ." if is_kannada else "Apply fertilizers timely."
        ]
    else:
        irr = "ಬೆಳವಣಿಗೆಯ ಹಂತದಲ್ಲಿ ನೀರು ನಿಲ್ಲಿಸಿ." if is_kannada else "Maintain standing water during vegetative stage."
        fert = "ಸಾರಜನಕವನ್ನು ವಿಭಜಿಸಿ ನೀಡಿ." if is_kannada else "Apply nitrogen in split doses."
        pest = "ಕಾಂಡ ಕೊರೆಯುವ ಕೀಟದ ಬಗ್ಗೆ ಎಚ್ಚರವಿರಲಿ." if is_kannada else "Monitor for stem borer."
        harv = "ತೆನೆಗಳು ಹಳದಿ ಬಣ್ಣಕ್ಕೆ ತಿರುಗಿದಾಗ ಕೊಯ್ಲು ಮಾಡಿ." if is_kannada else "Harvest when panicles turn golden yellow."
        dis = "ಬೆಂಕಿ ರೋಗದ ಲಕ್ಷಣಗಳನ್ನು ಗಮನಿಸಿ." if is_kannada else "Watch for Blast disease symptoms."
        wea = "ಮಳೆಯ ಮುನ್ಸೂಚನೆ ಆಧರಿಸಿ ಕೃಷಿ ಚಟುವಟಿಕೆ ಯೋಜಿಸಿ." if is_kannada else "Plan activities based on rain forecasts."
        grow = "ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಕಳೆ ತೆಗೆಯಿರಿ." if is_kannada else "Ensure timely weeding for proper growth."
        title = "ಇಂದಿನ ಕೃಷಿ ಸಲಹೆ" if is_kannada else "Today's Advisory"
        summary = "ಭತ್ತದ ಬೆಳೆಗೆ ಸಾಮಾನ್ಯ ಸಲಹೆಗಳು." if is_kannada else "General guidelines for Paddy cultivation."
        recs = [
            "ನೀರಿನ ಮಟ್ಟವನ್ನು ಕಾಯ್ದುಕೊಳ್ಳಿ." if is_kannada else "Maintain water levels.",
            "ಕೀಟ ಬಾಧೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ." if is_kannada else "Inspect for pest attacks.",
            "ಕಳೆ ನಿರ್ವಹಣೆ ಮಾಡಿ." if is_kannada else "Manage weeds properly."
        ]

    return {
        "success": True,
        "language": lang,
        "crop": crop,
        "location": request.location or "Unknown",
        "source": "Verified Agricultural Guidance",
        "generated_at": datetime.utcnow().isoformat() + "Z",
        "weather_context": bool(request.weather_data),
        "market_context": bool(request.market_data),
        "disease_context": bool(request.disease_context),
        "fallback": True,
        "advisory": {
            "title": title,
            "summary": summary,
            "recommendations": recs,
            "irrigation": irr,
            "fertilizer_soil": fert,
            "pest_control": pest,
            "harvest_market": harv,
            "disease_management": dis,
            "weather_advisory": wea,
            "crop_growth": grow
        },
        "disclaimer": "AI advisory temporarily unavailable. Showing verified agricultural guidance."
    }

@router.post("/comprehensive")
def generate_comprehensive_advisory(
    request: ComprehensiveAdvisoryRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Only farmers can request advisories")

    profile = db.query(FarmerProfile).filter(FarmerProfile.user_id == current_user.id).first()
    
    crop = request.crop_type or (profile.crop_type if profile else "Unknown Crop")
    lang = request.language
    location = request.location or (profile.location if profile else "Unknown Location")
    farm_size = request.farm_size or (str(profile.farm_size_acres) if profile else "Unknown Size")
    soil = request.soil_type or "Unknown Soil"

    context_str = (
        f"Crop: {crop}\n"
        f"Location: {location}\n"
        f"Farm Size: {farm_size} acres\n"
        f"Soil Type: {soil}\n"
        f"Weather Context: {request.weather_data}\n"
        f"Market Context: {request.market_data}\n"
    )

    if request.disease_context:
        context_str += f"Disease Context: {request.disease_context}\n"

    if IS_LLM_CONFIGURED:
        prompt = (
            f"You are ASTRA AI, an expert agricultural advisor for farmers. "
            f"Provide a comprehensive farming advisory based on the following context:\n{context_str}\n"
            f"Do not invent pesticide dosages, weather observations, or market prices. Suggest verified sources.\n"
            f"Reply exclusively in {lang}.\n"
            f"OUTPUT ONLY STRICT JSON in this exact format, with no markdown, no reasoning, and no extra text:\n"
            f'{{"title": "Today\'s Advisory", "summary": "brief summary", "recommendations": ["rec1", "rec2", "rec3"], "irrigation": "advice", "fertilizer_soil": "advice", "pest_control": "advice", "harvest_market": "advice", "disease_management": "advice", "weather_advisory": "advice", "crop_growth": "advice"}}'
        )
        try:
            response_text = call_gemini(prompt)
            match = re.search(r'\{.*\}', response_text.strip(), re.DOTALL)
            if match:
                clean_json = match.group(0)
                adv_data = json.loads(clean_json)
                
                return {
                    "success": True,
                    "language": lang,
                    "crop": crop,
                    "location": location,
                    "source": "Gemini",
                    "generated_at": datetime.utcnow().isoformat() + "Z",
                    "weather_context": bool(request.weather_data),
                    "market_context": bool(request.market_data),
                    "disease_context": bool(request.disease_context),
                    "fallback": False,
                    "advisory": adv_data,
                    "disclaimer": "AI generated advisory. Always verify with local agricultural experts."
                }
            else:
                raise ValueError("No JSON object found in response")
        except Exception as e:
            print(f"Gemini Advisory Error: {e}")
            return get_fallback_advisory(request, crop, lang)
    else:
        return get_fallback_advisory(request, crop, lang)

