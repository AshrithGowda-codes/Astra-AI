from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api import deps
from app.core.config import settings
from app.models.user import User, UserRole
from app.models.market import MarketPrice
from app.models.profile import CropEnum
from app.schemas.market import MarketAnalysisResponse, MarketComparisonResponse, MarketComparisonItem
from app.services.market_data.market_service import MarketService
import urllib.request
import urllib.parse
import json

router = APIRouter()

@router.get("/debug/agmarknet")
def debug_agmarknet(
    crop: str = Query(...),
    state: str = Query(None),
    market: str = Query(None),
    days: int = Query(180)
):
    api_key = settings.DATA_GOV_IN_API_KEY
    RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070"

    if not api_key:
        return {
            "source": "AgMARKNET/data.gov.in",
            "error": "DATA_GOV_IN_API_KEY is not configured.",
            "raw_record_count": 0,
            "sample_records": []
        }

    url = f"https://api.data.gov.in/resource/{RESOURCE_ID}?api-key={urllib.parse.quote(api_key)}&format=json&limit=500"
    safe_url = f"https://api.data.gov.in/resource/{RESOURCE_ID}?api-key=REDACTED&format=json&limit=500"
    if crop:
        encoded_crop = urllib.parse.quote(crop)
        url += f"&filters[commodity]={encoded_crop}"
        safe_url += f"&filters[commodity]={encoded_crop}"
    if state and state != "All":
        encoded_state = urllib.parse.quote(state)
        url += f"&filters[state]={encoded_state}"
        safe_url += f"&filters[state]={encoded_state}"
    if market and market != "All":
        encoded_market = urllib.parse.quote(market)
        url += f"&filters[market]={encoded_market}"
        safe_url += f"&filters[market]={encoded_market}"
        
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        res = urllib.request.urlopen(req, timeout=3)
        data = json.loads(res.read().decode('utf-8'))
        records = data.get('records', [])
        return {
            "source": "AgMARKNET/data.gov.in",
            "request": {"url": safe_url},
            "raw_record_count": len(records),
            "normalized_record_count": len(records),
            "matching_record_count": len(records),
            "sample_records": records[:5] if records else []
        }
    except Exception as e:
        return {
            "source": "AgMARKNET/data.gov.in",
            "request": {"url": safe_url},
            "error": str(e),
            "raw_record_count": 0,
            "sample_records": []
        }

@router.get("/providers")
def get_providers(db: Session = Depends(deps.get_db), current_user: User = Depends(deps.get_current_active_user)):
    if current_user.role not in [UserRole.farmer, UserRole.buyer]:
        raise HTTPException(status_code=403, detail="Not authorized")
    svc = MarketService(db)
    return {"providers": svc.get_providers_status()}

@router.get("/locations", response_model=List[str])
def get_market_locations(
    crop: CropEnum = Query(...),
    state: Optional[str] = Query(None),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role not in [UserRole.farmer, UserRole.buyer]:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    query = db.query(MarketPrice.market_name).filter(MarketPrice.crop_type == crop)
    if state and state != "All":
        query = query.filter(MarketPrice.state == state)
        
    locations = query.distinct().order_by(MarketPrice.market_name).all()
    # We could also pull from live API if we want, but DB cache is safer for filters
    return [loc[0] for loc in locations]

@router.get("/states", response_model=List[str])
def get_market_states(
    crop: CropEnum = Query(...),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role not in [UserRole.farmer, UserRole.buyer]:
        raise HTTPException(status_code=403, detail="Not authorized")
    states = db.query(MarketPrice.state).filter(MarketPrice.crop_type == crop).distinct().order_by(MarketPrice.state).all()
    # Default list just in case
    db_states = [s[0] for s in states if s[0]]
    if "Karnataka" not in db_states:
        db_states.append("Karnataka")
    if "Kerala" not in db_states:
        db_states.append("Kerala")
    return sorted(list(set(db_states)))

@router.get("/analysis")
def get_market_analysis(
    crop: CropEnum = Query(...),
    state: str = Query(default="All"),
    market: str = Query(default="All"),
    days: int = Query(default=180),
    force_refresh: bool = Query(default=False),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role not in [UserRole.farmer, UserRole.buyer]:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    svc = MarketService(db)
    result = svc.fetch_market_data(crop, state, market, days, force_refresh)
    
    if not result.get('data_available'):
        return {
            "data_available": False,
            "source": "Multiple Providers",
            "crop": crop.value,
            "state": state,
            "market": market,
            "message": result.get('message', "Market data temporarily unavailable."),
            "latest": None,
            "history": [],
            "comparison": [],
            "forecast": None,
            "providers": result.get('providers', [])
        }
        
    records = result['records']
    # Sort just in case
    records.sort(key=lambda x: x['date'])
    
    latest_record = records[-1]
    
    # Trends
    trends = []
    # If multiple markets, aggregate by date
    if market == "All" and state != "All":
        from collections import defaultdict
        daily_prices = defaultdict(list)
        for r in records:
            daily_prices[r['date']].append(r)
            
        for d in sorted(daily_prices.keys()):
            day_records = daily_prices[d]
            avg_price = sum(r['modal_price'] for r in day_records) / len(day_records)
            trends.append({
                "date": d,
                "price": avg_price,
                "min_price": min((r['min_price'] for r in day_records if r['min_price']), default=None),
                "max_price": max((r['max_price'] for r in day_records if r['max_price']), default=None),
                "variety": "Various",
                "unit": day_records[0]['unit'],
                "is_predicted": False
            })
            
        latest_records = daily_prices[sorted(daily_prices.keys())[-1]]
        latest = {
            "market": "Multiple Markets",
            "district": "Various",
            "date": latest_records[0]['date'],
            "variety": "Various",
            "min_price": min((r['min_price'] for r in latest_records if r['min_price']), default=None),
            "max_price": max((r['max_price'] for r in latest_records if r['max_price']), default=None),
            "modal_price": sum(r['modal_price'] for r in latest_records) / len(latest_records),
            "unit": latest_records[0]['unit']
        }
    else:
        trends = [
            {
                "date": r['date'], 
                "price": r['modal_price'], 
                "min_price": r['min_price'],
                "max_price": r['max_price'],
                "variety": r['variety'],
                "unit": r['unit'],
                "is_predicted": False
            } 
            for r in records
        ]
        latest = {
            "market": latest_record['market'],
            "district": latest_record['district'],
            "date": latest_record['date'],
            "variety": latest_record['variety'],
            "min_price": latest_record['min_price'],
            "max_price": latest_record['max_price'],
            "modal_price": latest_record['modal_price'],
            "unit": latest_record['unit']
        }

    forecast_data = None
    valid_trends = [t for t in trends if t['price'] > 0]
    if len(valid_trends) >= 5:
        dates = [datetime.strptime(t['date'], "%Y-%m-%d").date() for t in valid_trends]
        prices = [t['price'] for t in valid_trends]
        
        base_date = dates[0]
        x = [(d - base_date).days for d in dates]
        y = prices
        
        n = len(x)
        sum_x = sum(x)
        sum_y = sum(y)
        sum_xy = sum(xi * yi for xi, yi in zip(x, y))
        sum_xx = sum(xi * xi for xi in x)
        
        denominator = (n * sum_xx - sum_x * sum_x)
        if denominator != 0:
            m = (n * sum_xy - sum_x * sum_y) / denominator
            c = (sum_y - m * sum_x) / n
            
            latest_x = (dates[-1] - base_date).days
            latest_price = y[-1]
            
            min_price = min(y)
            max_price = max(y)
            lower_bound = min(min_price, latest_price) * 0.7
            upper_bound = max(max_price, latest_price) * 1.3
            
            def bound_price(p):
                return max(lower_bound, min(upper_bound, p))
                
            f_7d = bound_price(m * (latest_x + 7) + c)
            f_15d = bound_price(m * (latest_x + 15) + c)
            f_30d = bound_price(m * (latest_x + 30) + c)
            
            confidence = "limited" if n < 10 else ("moderate" if n < 30 else "high")
            forecast_data = {
                "method": "weighted_linear_regression",
                "data_points": n,
                "unit": latest.get("unit", "Quintal"),
                "forecast_7d": {"price": round(f_7d, 2), "confidence": confidence},
                "forecast_15d": {"price": round(f_15d, 2), "confidence": confidence},
                "forecast_30d": {"price": round(f_30d, 2), "confidence": confidence}
            }
            

    return {
        "data_available": True,
        "provider": result.get('provider'),
        "source": latest_record.get('source'),
        "source_url": latest_record.get('source_url'),
        "crop": crop.value,
        "state": state,
        "market": market,
        "latest": latest,
        "history": trends,
        "comparison": [],
        "forecast": forecast_data,
        "providers": result.get('providers', [])
    }

@router.get("/comparison")
def get_market_comparison(
    crop: CropEnum = Query(...),
    state: str = Query(...),
    days: int = Query(default=30),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user)
):
    if current_user.role not in [UserRole.farmer, UserRole.buyer]:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    svc = MarketService(db)
    result = svc.fetch_market_data(crop, state, "All", days)
    
    if not result.get('data_available'):
        return {
            "crop": crop.value,
            "state": state,
            "comparisons": []
        }
        
    records = result['records']
    
    from collections import defaultdict
    market_data = defaultdict(list)
    for r in records:
        market_data[r['market']].append(r)
        
    comparisons = []
    for m, m_records in market_data.items():
        if not m_records: continue
        # sort by date desc
        m_records.sort(key=lambda x: x['date'], reverse=True)
        latest = m_records[0]
        
        item = {
            "market": m,
            "district": latest['district'],
            "price": latest['modal_price'],
            "date": latest['date'],
            "trend": None,
            "trend_direction": None
        }
        
        # Find previous date
        if len(m_records) > 1:
            prev = m_records[1]
            if prev['modal_price'] > 0:
                change = ((latest['modal_price'] - prev['modal_price']) / prev['modal_price']) * 100
                item['trend'] = round(change, 1)
                if change > 0: item['trend_direction'] = "up"
                elif change < 0: item['trend_direction'] = "down"
                else: item['trend_direction'] = "flat"
            
        comparisons.append(item)
        
    # Sort by date desc, then price desc, limit to top 10 for UI
    comparisons.sort(key=lambda x: (x['date'], x['price']), reverse=True)
    return {
        "crop": crop.value,
        "state": state,
        "comparisons": comparisons[:10]
    }
