import os
import shutil
import torch
import json
import logging
from torchvision import transforms, models
from PIL import Image, UnidentifiedImageError
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.api import deps
from app.models.user import User, UserRole
from app.models.detection import DetectionHistory
from app.models.profile import CropEnum
from app.schemas.detection import DetectionResponse, DetectionHistoryResponse
from app.core.config import settings
from app.services.crop_validator import validate_crop_image, REJECTION_MESSAGE, BLURRY_MESSAGE

router = APIRouter()

UPLOAD_DIR = "uploads/detections"
os.makedirs(UPLOAD_DIR, exist_ok=True)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "ml", "unified_v2_crop_disease_model.pth")
device = torch.device("cpu")
model = None
classes = []

# Try to load the model on startup if it exists
try:
    if os.path.exists(MODEL_PATH):
        checkpoint = torch.load(MODEL_PATH, map_location=device)
        classes = checkpoint['classes']
        model = models.mobilenet_v2(pretrained=False)
        model.classifier[1] = torch.nn.Linear(model.last_channel, len(classes))
        model.load_state_dict(checkpoint['state_dict'])
        model.eval()
        print("Disease detection model loaded successfully.")
    else:
        print(f"Warning: Disease detection model not found at {MODEL_PATH}")
except Exception as e:
    print(f"Error loading model: {e}")

img_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

def clean_class_name(prediction: str) -> tuple[str, bool]:
    is_healthy = False
    clean_name = prediction.replace("_", " ").title()
    
    if "Paddy" in clean_name:
        clean_name = clean_name.replace("Paddy ", "")
        if "Normal" in clean_name:
            clean_name = "Healthy Paddy"
            is_healthy = True
    elif "Arecanut" in clean_name:
        clean_name = clean_name.replace("Arecanut ", "")
        if "Healthy" in clean_name:
            clean_name = f"Healthy {clean_name.replace('Healthy ', '')}".strip()
            is_healthy = True
            
    return clean_name, is_healthy

from app.core.disease_kb import DISEASE_KB

def get_local_explanation(disease: str, is_healthy: bool):
    if is_healthy:
        return (
            "Your crop appears healthy! Continue with your regular maintenance schedule.",
            "ನಿಮ್ಮ ಬೆಳೆ ಆರೋಗ್ಯಕರವಾಗಿ ಕಾಣುತ್ತಿದೆ! ನಿಮ್ಮ ಸಾಮಾನ್ಯ ನಿರ್ವಹಣಾ ವೇಳಾಪಟ್ಟಿಯನ್ನು ಮುಂದುವರಿಸಿ.",
            None
        )
        
    info = DISEASE_KB.get(disease)
    if info:
        return (info.get("en"), info.get("kn"), info.get("treatment_options"))
    else:
        return (
            f"Disease: {disease}. Please consult a local agricultural expert for detailed management practices.",
            f"ರೋಗ: {disease}. ವಿವರವಾದ ನಿರ್ವಹಣಾ ಅಭ್ಯಾಸಗಳಿಗಾಗಿ ದಯವಿಟ್ಟು ಸ್ಥಳೀಯ ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.",
            None
        )

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

@router.post("/scan", response_model=DetectionResponse)
async def scan_crop(
    crop_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Not enough privileges")

    # 1. Check file extension
    filename = file.filename or "upload.jpg"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Invalid file type. Supported formats: JPEG, PNG, WebP.")

    # 2. Check content-type header
    if not (file.content_type and file.content_type.startswith("image/")):
        raise HTTPException(status_code=400, detail="Please upload a valid crop image.")

    # 3. Check file size (max 5MB, non-empty)
    file.file.seek(0, 2)
    file_size = file.file.tell()
    file.file.seek(0)

    if file_size == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    if file_size > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image is too large. Maximum allowed size is 5MB.")

    # Save to disk
    file_path = os.path.join(UPLOAD_DIR, f"{current_user.id}_{filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 4. Check image decoding & corruption
    try:
        image = Image.open(file_path)
        image.verify()  # Verify image integrity
        image = Image.open(file_path).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError) as e:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail="Corrupt or invalid image file. Please upload a valid image.")

    # 5. Crop validation layer: Ensure image is Arecanut or Paddy
    crop_val = validate_crop_image(file_path, crop_type)
    if not crop_val["is_valid"]:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=400, detail=crop_val["message"])

    if model is None:
        raise HTTPException(status_code=503, detail="AI disease detection is temporarily unavailable.")

    try:
        input_tensor = img_transform(image).unsqueeze(0).to(device)
        
        with torch.no_grad():
            outputs = model(input_tensor)
            temperature = 1.5
            probabilities = torch.nn.functional.softmax(outputs[0] / temperature, dim=0)
            confidence, predicted_idx = torch.max(probabilities, 0)
            
            prediction = classes[predicted_idx.item()]
            conf_score = confidence.item()
            
        disease_clean, is_healthy = clean_class_name(prediction)
        
        try:
            crop_enum_val = CropEnum(crop_type)
        except ValueError:
            crop_enum_val = CropEnum.paddy
            
        history = DetectionHistory(
            user_id=current_user.id,
            crop_type=crop_enum_val,
            image_url=file_path,
            prediction=prediction,
            confidence=conf_score
        )
        db.add(history)
        db.commit()
        db.refresh(history)

        exp_en, exp_kn, treatment_options = get_local_explanation(disease_clean, is_healthy)

        return DetectionResponse(
            id=history.id,
            crop_type=crop_type,
            prediction=prediction,
            disease=disease_clean,
            is_healthy=is_healthy,
            confidence=conf_score,
            message="Analysis Complete.",
            is_model_loaded=True,
            explanation_en=exp_en,
            explanation_kn=exp_kn,
            treatment_options=treatment_options,
            success=True
        )
    except Exception as e:
        import traceback
        logging.error(f"Inference error: {str(e)}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Disease detection service encountered an error: {str(e)}")

@router.get("/history", response_model=List[DetectionHistoryResponse])
def get_history(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Not enough privileges")
        
    history = db.query(DetectionHistory).filter(DetectionHistory.user_id == current_user.id).order_by(DetectionHistory.created_at.desc()).all()
    return history

@router.get("/treatment")
def get_treatment(
    crop: str,
    disease: str,
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Not enough privileges")
        
    from app.services.disease_treatments import get_treatment_guidance
    return get_treatment_guidance(crop, disease)
