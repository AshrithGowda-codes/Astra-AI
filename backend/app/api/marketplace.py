from sqlalchemy.exc import IntegrityError
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import or_
import uuid
import os
import shutil
from app.api import deps
from app.models.user import User, UserRole
from app.models.marketplace import CropListing, Enquiry, ListingStatus, EnquiryStatus, SavedFarmer
from app.models.notification import Notification, NotificationType
from app.schemas.marketplace import (
    EnquiryMessageCreate,
    ListingCreate, ListingUpdate, ListingResponse,
    EnquiryCreate, EnquiryResponse,
    SavedFarmerResponse
)

router = APIRouter()

# --- FARMER ROUTES (Listings) ---

@router.post("/upload-image")
def upload_marketplace_image(
    file: UploadFile = File(...),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Only farmers can upload images.")
        
    ext = file.filename.split(".")[-1]
    filename = f"{uuid.uuid4().hex}.{ext}"
    os.makedirs("uploads/marketplace", exist_ok=True)
    filepath = os.path.join("uploads/marketplace", filename)
    
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    return {"image_url": f"/uploads/marketplace/{filename}"}

@router.post("/listings", response_model=ListingResponse)
def create_listing(
    listing_in: ListingCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Only farmers can create listings")
        
    listing = CropListing(
        farmer_id=current_user.id,
        **listing_in.model_dump()
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    
    # Attach farmer name for the response
    listing.farmer_name = current_user.full_name
    return listing

@router.get("/listings/me", response_model=List[ListingResponse])
def get_my_listings(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Only farmers can view their own listings here")
        
    listings = db.query(CropListing).filter(CropListing.farmer_id == current_user.id).all()
    for l in listings:
        l.farmer_name = current_user.full_name
    return listings

@router.put("/listings/{listing_id}", response_model=ListingResponse)
def update_listing(
    listing_id: int,
    listing_in: ListingUpdate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    listing = db.query(CropListing).filter(CropListing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
        
    if listing.farmer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this listing")
        
    update_data = listing_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(listing, field, value)
        
    db.commit()
    db.refresh(listing)
    listing.farmer_name = current_user.full_name
    return listing

@router.delete("/listings/{listing_id}")
def delete_listing(
    listing_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    listing = db.query(CropListing).filter(CropListing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
        
    if listing.farmer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this listing")
        
    db.delete(listing)
    db.commit()
    return {"message": "Listing deleted successfully"}

# --- BUYER ROUTES (Browse & Enquiries) ---

@router.get("/listings", response_model=List[ListingResponse])
def browse_listings(
    crop: Optional[str] = None,
    variety: Optional[str] = None,
    location: Optional[str] = None,
    farmer_id: Optional[int] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    delivery_payer: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    query = db.query(CropListing).filter(CropListing.status == ListingStatus.active)
    
    if crop:
        query = query.filter(CropListing.crop_type.ilike(f"%{crop}%"))
    if variety and variety != "All":
        query = query.filter(CropListing.variety.ilike(f"%{variety}%"))
    if location:
        query = query.filter(CropListing.location.ilike(f"%{location}%"))
    if farmer_id:
        query = query.filter(CropListing.farmer_id == farmer_id)
    if min_price is not None:
        query = query.filter(CropListing.asking_price >= min_price)
    if max_price is not None:
        query = query.filter(CropListing.asking_price <= max_price)
    if delivery_payer and delivery_payer != "All":
        query = query.filter(CropListing.delivery_charge_payer == delivery_payer.upper())
        
    listings = query.order_by(CropListing.created_at.desc()).all()
    
    # Attach farmer names
    for l in listings:
        l.farmer_name = l.farmer.full_name if l.farmer else "Unknown Farmer"
        
    return listings

@router.get("/listings/{listing_id}", response_model=ListingResponse)
def get_listing_details(
    listing_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    listing = db.query(CropListing).filter(CropListing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    listing.farmer_name = listing.farmer.full_name if listing.farmer else "Unknown Farmer"
    return listing

@router.post("/enquiries", response_model=EnquiryResponse)
def submit_enquiry(
    enquiry_in: EnquiryCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.buyer:
        raise HTTPException(status_code=403, detail="Only buyers can submit enquiries")
        
    listing = db.query(CropListing).filter(CropListing.id == enquiry_in.listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
        
    if listing.status != ListingStatus.active:
        raise HTTPException(status_code=400, detail="This listing is no longer available.")
        
    if enquiry_in.quantity is not None:
        if enquiry_in.quantity <= 0:
            raise HTTPException(status_code=400, detail="Quantity must be greater than zero.")
        if enquiry_in.quantity > listing.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Requested quantity ({enquiry_in.quantity}) exceeds available stock ({listing.quantity} {listing.unit})."
            )
            
    if enquiry_in.proposed_price is not None and enquiry_in.proposed_price <= 0:
        raise HTTPException(status_code=400, detail="Proposed price must be greater than zero.")
        
    try:
        enquiry = Enquiry(
            buyer_id=current_user.id,
            listing_id=enquiry_in.listing_id,
            message=enquiry_in.message,
            quantity=enquiry_in.quantity,
            proposed_price=enquiry_in.proposed_price
        )
        db.add(enquiry)
        db.commit()
        db.refresh(enquiry)
        
        # Create notification for farmer
        notif = Notification(
            user_id=listing.farmer_id,
            type=NotificationType.BUYER_ENQUIRY,
            title="New Buyer Enquiry",
            message=f"Buyer {current_user.full_name} is interested in your listing of {listing.quantity} {listing.unit} of {listing.crop_type}."
        )
        db.add(notif)
        db.commit()
        
        enquiry.buyer_name = current_user.full_name
        return enquiry
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="You have already submitted an enquiry for this listing.")

# --- SHARED (View Enquiries) ---

@router.get("/enquiries", response_model=List[EnquiryResponse])
def get_enquiries(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    from app.models.marketplace import EnquiryMessage
    if current_user.role == UserRole.buyer:
        enquiries = db.query(Enquiry).filter(Enquiry.buyer_id == current_user.id).order_by(Enquiry.created_at.desc()).all()
    elif current_user.role == UserRole.farmer:
        enquiries = db.query(Enquiry).join(CropListing).filter(CropListing.farmer_id == current_user.id).order_by(Enquiry.created_at.desc()).all()
    elif current_user.role == UserRole.admin:
        enquiries = db.query(Enquiry).order_by(Enquiry.created_at.desc()).all()
    else:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    for e in enquiries:
        e.buyer_name = e.buyer.full_name if e.buyer else "Unknown Buyer"
        e.farmer_name = e.listing.farmer.full_name if e.listing and e.listing.farmer else "Unknown Farmer"
        e.farmer_id = e.listing.farmer_id if e.listing else None
        if e.listing:
            e.listing_crop = e.listing.crop_type
            e.listing_quantity = e.listing.quantity
            e.listing_asking_price = e.listing.asking_price
            e.listing_delivery_charge_payer = e.listing.delivery_charge_payer
        
        # Attach messages
        msgs = db.query(EnquiryMessage).filter(EnquiryMessage.enquiry_id == e.id).order_by(EnquiryMessage.created_at.asc()).all()
        for m in msgs:
            m.sender_role = m.sender.role
            m.sender_name = m.sender.full_name
        e.messages = msgs
        
        # Attach phone numbers/locations if accepted or completed or replied
        if e.status in [EnquiryStatus.accepted, EnquiryStatus.replied, EnquiryStatus.completed]:
            if current_user.role in [UserRole.farmer, UserRole.admin]:
                e.buyer_phone = "Not provided"
                if hasattr(e.buyer, "buyer_profile") and e.buyer.buyer_profile:
                    bps = e.buyer.buyer_profile
                    if isinstance(bps, list) and len(bps) > 0:
                        e.buyer_phone = bps[0].contact_phone or "Not provided"
                        e.buyer_location = bps[0].delivery_address
                    elif not isinstance(bps, list):
                        e.buyer_phone = bps.contact_phone or "Not provided"
                        e.buyer_location = bps.delivery_address
            if current_user.role in [UserRole.buyer, UserRole.admin]:
                e.farmer_phone = "Not provided"
                if e.listing and e.listing.farmer and hasattr(e.listing.farmer, "farmer_profile") and e.listing.farmer.farmer_profile:
                    fps = e.listing.farmer.farmer_profile
                    if isinstance(fps, list) and len(fps) > 0:
                        e.farmer_phone = fps[0].mobile_number or "Mobile number not available"
                        e.farmer_location = fps[0].location
                    elif not isinstance(fps, list):
                        e.farmer_phone = fps.mobile_number or "Mobile number not available"
                        e.farmer_location = fps.location

    return enquiries

@router.post("/enquiries/{enquiry_id}/accept", response_model=EnquiryResponse)
def accept_enquiry(enquiry_id: int, db: Session = Depends(deps.get_db), current_user: User = Depends(deps.get_current_active_user)):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Not authorized")
    enquiry = db.query(Enquiry).join(CropListing).filter(Enquiry.id == enquiry_id, CropListing.farmer_id == current_user.id).first()
    if not enquiry: raise HTTPException(status_code=404, detail="Enquiry not found")
    
    enquiry.status = EnquiryStatus.accepted
    
    notif = Notification(
        user_id=enquiry.buyer_id,
        type=NotificationType.ENQUIRY_ACCEPTED,
        title="Enquiry Accepted",
        message=f"Your enquiry for {enquiry.listing.crop_type} has been accepted by the farmer. You can now view their contact details."
    )
    db.add(notif)
    db.commit()
    db.refresh(enquiry)
    return enquiry

@router.post("/enquiries/{enquiry_id}/reject", response_model=EnquiryResponse)
def reject_enquiry(enquiry_id: int, db: Session = Depends(deps.get_db), current_user: User = Depends(deps.get_current_active_user)):
    if current_user.role != UserRole.farmer:
        raise HTTPException(status_code=403, detail="Not authorized")
    enquiry = db.query(Enquiry).join(CropListing).filter(Enquiry.id == enquiry_id, CropListing.farmer_id == current_user.id).first()
    if not enquiry: raise HTTPException(status_code=404, detail="Enquiry not found")
    
    enquiry.status = EnquiryStatus.rejected
    
    notif = Notification(
        user_id=enquiry.buyer_id,
        type=NotificationType.ENQUIRY_REJECTED,
        title="Enquiry Rejected",
        message=f"Your enquiry for {enquiry.listing.crop_type} was not accepted."
    )
    db.add(notif)
    db.commit()
    db.refresh(enquiry)
    return enquiry

@router.post("/enquiries/{enquiry_id}/reply")
def reply_enquiry(enquiry_id: int, reply_in: EnquiryMessageCreate, db: Session = Depends(deps.get_db), current_user: User = Depends(deps.get_current_active_user)):
    enquiry = db.query(Enquiry).filter(Enquiry.id == enquiry_id).first()
    if not enquiry: raise HTTPException(status_code=404, detail="Enquiry not found")
    
    listing = db.query(CropListing).filter(CropListing.id == enquiry.listing_id).first()
    if current_user.id not in [enquiry.buyer_id, listing.farmer_id] and current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Not authorized to reply to this enquiry")
        
    from app.models.marketplace import EnquiryMessage
    msg = EnquiryMessage(enquiry_id=enquiry.id, sender_id=current_user.id, message=reply_in.message)
    db.add(msg)
    
    if current_user.id == listing.farmer_id:
        enquiry.status = EnquiryStatus.replied
        notif = Notification(user_id=enquiry.buyer_id, type=NotificationType.BUYER_REPLY, title="New Reply", message=f"The farmer has replied to your enquiry for {listing.crop_type}.")
        db.add(notif)
    else:
        notif = Notification(user_id=listing.farmer_id, type=NotificationType.BUYER_REPLY, title="New Reply", message=f"The buyer has replied to your enquiry for {listing.crop_type}.")
        db.add(notif)
        
    db.commit()
    return {"message": "Reply sent successfully"}

# --- SAVED FARMERS ENDPOINTS ---

@router.get("/saved-farmers", response_model=List[SavedFarmerResponse])
def get_saved_farmers(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.buyer and current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Only buyers can access saved farmers")
        
    saved = db.query(SavedFarmer).filter(SavedFarmer.buyer_id == current_user.id).order_by(SavedFarmer.created_at.desc()).all()
    results = []
    for s in saved:
        farmer = s.farmer
        if not farmer:
            continue
        location = "Karnataka"
        primary_crop = "Arecanut"
        mobile_number = None
        if hasattr(farmer, "farmer_profile") and farmer.farmer_profile:
            fps = farmer.farmer_profile
            fp = fps[0] if isinstance(fps, list) and len(fps) > 0 else (fps if not isinstance(fps, list) else None)
            if fp:
                location = fp.location or location
                primary_crop = fp.crop_type.value if hasattr(fp.crop_type, 'value') else str(fp.crop_type)
                mobile_number = fp.mobile_number
        
        active_listings = db.query(CropListing).filter(CropListing.farmer_id == farmer.id, CropListing.status == ListingStatus.active).count()
        results.append(SavedFarmerResponse(
            id=s.id,
            farmer_id=farmer.id,
            farmer_name=farmer.full_name or "Farmer",
            location=location,
            primary_crop=primary_crop,
            mobile_number=mobile_number,
            rating=4.8,
            verified=True,
            active_listings_count=active_listings,
            created_at=s.created_at
        ))
    return results

@router.post("/saved-farmers/{farmer_id}")
def save_farmer(
    farmer_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.buyer and current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Only buyers can save farmers")
        
    farmer = db.query(User).filter(User.id == farmer_id, User.role == UserRole.farmer).first()
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
        
    existing = db.query(SavedFarmer).filter(SavedFarmer.buyer_id == current_user.id, SavedFarmer.farmer_id == farmer_id).first()
    if existing:
        return {"message": "Farmer already saved", "saved_id": existing.id}
        
    saved = SavedFarmer(buyer_id=current_user.id, farmer_id=farmer_id)
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return {"message": "Farmer saved successfully", "saved_id": saved.id}

@router.delete("/saved-farmers/{farmer_id}")
def unsave_farmer(
    farmer_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role != UserRole.buyer and current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Only buyers can unsave farmers")
        
    saved = db.query(SavedFarmer).filter(SavedFarmer.buyer_id == current_user.id, SavedFarmer.farmer_id == farmer_id).first()
    if not saved:
        return {"message": "Farmer was not saved"}
        
    db.delete(saved)
    db.commit()
    return {"message": "Farmer removed from saved"}

# --- ORDERS WORKFLOW ---

@router.get('/orders')
def get_buyer_orders(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role == UserRole.buyer:
        accepted_enquiries = (
            db.query(Enquiry)
            .filter(
                Enquiry.buyer_id == current_user.id,
                Enquiry.status.in_([EnquiryStatus.accepted, EnquiryStatus.replied, EnquiryStatus.completed])
            )
            .order_by(Enquiry.created_at.desc())
            .all()
        )
    elif current_user.role == UserRole.farmer:
        accepted_enquiries = (
            db.query(Enquiry)
            .join(CropListing)
            .filter(
                CropListing.farmer_id == current_user.id,
                Enquiry.status.in_([EnquiryStatus.accepted, EnquiryStatus.replied, EnquiryStatus.completed])
            )
            .order_by(Enquiry.created_at.desc())
            .all()
        )
    elif current_user.role == UserRole.admin:
        accepted_enquiries = (
            db.query(Enquiry)
            .filter(Enquiry.status.in_([EnquiryStatus.accepted, EnquiryStatus.replied, EnquiryStatus.completed]))
            .order_by(Enquiry.created_at.desc())
            .all()
        )
    else:
        raise HTTPException(status_code=403, detail="Not authorized")

    orders = []
    for enq in accepted_enquiries:
        listing = enq.listing
        farmer = listing.farmer if listing else None
        buyer = enq.buyer
        
        farmer_phone = None
        farmer_location = listing.location if listing else "Karnataka"
        if farmer and hasattr(farmer, "farmer_profile") and farmer.farmer_profile:
            fps = farmer.farmer_profile
            fp = fps[0] if isinstance(fps, list) and len(fps) > 0 else (fps if not isinstance(fps, list) else None)
            if fp:
                farmer_phone = fp.mobile_number
                if fp.location:
                    farmer_location = fp.location

        buyer_phone = None
        buyer_address = None
        if buyer and hasattr(buyer, "buyer_profile") and buyer.buyer_profile:
            bps = buyer.buyer_profile
            bp = bps[0] if isinstance(bps, list) and len(bps) > 0 else (bps if not isinstance(bps, list) else None)
            if bp:
                buyer_phone = bp.contact_phone
                buyer_address = bp.delivery_address

        quantity = enq.quantity if enq.quantity else (listing.quantity if listing else 1.0)
        price = enq.proposed_price if enq.proposed_price else (listing.asking_price if listing else 0.0)
        total_amount = round(quantity * price, 2)

        status_display = "Completed" if enq.status == EnquiryStatus.completed else "Confirmed"

        orders.append({
            "order_id": f"ORD-{enq.id:05d}",
            "enquiry_id": enq.id,
            "listing_id": listing.id if listing else None,
            "crop_type": listing.crop_type if listing else "Crop",
            "variety": listing.variety if listing else "Common",
            "farmer_id": farmer.id if farmer else None,
            "farmer_name": farmer.full_name if farmer else "Farmer",
            "farmer_phone": farmer_phone,
            "farmer_location": farmer_location,
            "buyer_id": buyer.id if buyer else None,
            "buyer_name": buyer.full_name if buyer else "Buyer",
            "buyer_phone": buyer_phone,
            "buyer_address": buyer_address,
            "quantity": quantity,
            "unit": listing.unit if listing else "Quintals",
            "agreed_price": price,
            "total_amount": total_amount,
            "delivery_charge_payer": listing.delivery_charge_payer if listing else "FARMER",
            "status": status_display,
            "created_at": enq.created_at
        })

    return orders