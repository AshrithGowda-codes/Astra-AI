from typing import List, Optional
from app.models.profile import FarmerProfile
from app.models.scheme import GovernmentScheme
import json

class SchemeMatchingEngine:
    @staticmethod
    def match_schemes(schemes: List[GovernmentScheme], profile: Optional[FarmerProfile]) -> List[dict]:
        matched_schemes = []
        
        for scheme in schemes:
            is_match = False
            match_reason = []
            
            if not profile:
                # Without a profile, we can't do targeted matching.
                pass
            else:
                # 1. State check
                scheme_states = [s.strip().lower() for s in scheme.applicable_states.split(",")] if scheme.applicable_states else ["all_india"]
                farmer_state = profile.state.lower() if profile.state else ""
                
                state_match = "all_india" in scheme_states or "all india" in scheme_states or "india" in scheme_states
                
                if profile.location and not state_match:
                    for st in scheme_states:
                        if st in profile.location.lower() or st in farmer_state:
                            state_match = True
                            break
                            
                if not profile.location and not profile.state:
                    state_match = True # Assume true if we don't know
                    
                # 2. Crop check
                scheme_crops = [c.strip().lower() for c in scheme.applicable_crops.split(",")] if scheme.applicable_crops else ["all"]
                crop_match = "all" in scheme_crops
                farmer_crop = profile.crop_type.name.lower() if profile.crop_type else ""
                
                if not crop_match and farmer_crop:
                    for c in scheme_crops:
                        if c in farmer_crop:
                            crop_match = True
                            break
                            
                if not farmer_crop:
                    crop_match = True

                if state_match and crop_match:
                    is_match = True
                    if "all_india" not in scheme_states and "all india" not in scheme_states and "india" not in scheme_states:
                        match_reason.append(f"Location is Karnataka")
                    if "all" not in scheme_crops:
                        match_reason.append(f"Primary crop is {farmer_crop.title()}")

            reason_str = "Matched because " + " and ".join(match_reason) + "." if match_reason else "Generally applicable based on your profile."
            
            if is_match:
                scheme_dict = {k: getattr(scheme, k) for k in scheme.__table__.columns.keys()}
                scheme_dict['match_reason'] = reason_str
                matched_schemes.append(scheme_dict)
                
        return matched_schemes
