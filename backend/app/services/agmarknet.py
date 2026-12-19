import urllib.request
import urllib.error
import urllib.parse
import json
import logging
from datetime import datetime
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.market import MarketPrice
from app.models.profile import CropEnum

logger = logging.getLogger(__name__)

# The dataset for Current Daily Price of Various Commodities
DATA_GOV_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070"

def get_crop_name_mapping(crop: CropEnum) -> str:
    # Map frontend crop names to AGMARKNET commodity names
    if crop == CropEnum.arecanut:
        return "Arecanut"
    elif crop == CropEnum.paddy:
        return "Paddy(Dhan)(Common)"  # A common designation used in the dataset
    return crop.value

def fetch_market_prices_from_api(crop: CropEnum, state: str = None, limit: int = 500) -> List[Dict[str, Any]]:
    api_key = settings.DATA_GOV_IN_API_KEY
    if not api_key:
        logger.warning("DATA_GOV_IN_API_KEY is not configured; skipping AgMARKNET API fetch.")
        return []
    commodity = get_crop_name_mapping(crop)
    # Using format=json, filtering by commodity, and applying a limit
    url = f"https://api.data.gov.in/resource/{DATA_GOV_RESOURCE_ID}?api-key={urllib.parse.quote(api_key)}&format=json&filters[commodity]={urllib.parse.quote(commodity)}&limit={limit}"
    
    if state and state != "All":
        url += f"&filters[state]={urllib.parse.quote(state)}"
        
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 200:
                data = json.loads(response.read().decode('utf-8'))
                return data.get('records', [])
            else:
                logger.error(f"Failed to fetch market data, status code: {response.status}")
                return []
    except urllib.error.HTTPError as e:
        logger.error(f"HTTPError fetching market data: {e.code} - {e.reason}")
        raise Exception(f"Upstream API Error: {e.code}")
    except Exception as e:
        logger.error(f"Error fetching market data: {str(e)}")
        raise e

def parse_price(price_str: Any) -> float:
    try:
        if price_str is None or str(price_str).lower() == 'na':
            return 0.0
        return float(price_str)
    except (ValueError, TypeError):
        return 0.0

def sync_market_prices(db: Session, crop: CropEnum, state: str = None):
    """
    Fetches latest records from AGMARKNET and imports them into MySQL.
    Prevents duplicate records.
    """
    records = fetch_market_prices_from_api(crop, state=state, limit=1000)
    if not records:
        return

    added_count = 0
    for record in records:
        # Example record fields from API:
        # state, district, market, commodity, variety, arrival_date, min_price, max_price, modal_price
        
        try:
            date_str = record.get('arrival_date', '')
            if not date_str:
                continue
                
            # Date format usually "DD/MM/YYYY"
            try:
                price_date = datetime.strptime(date_str, "%d/%m/%Y").date()
            except ValueError:
                # Try fallback format if needed
                price_date = datetime.strptime(date_str, "%Y-%m-%d").date()
            
            market_name = record.get('market', 'Unknown')
            variety = record.get('variety', 'Common')
            record_state = record.get('state', 'Unknown')
            
            # Check if record already exists (unique by market, crop, date, variety)
            existing = db.query(MarketPrice).filter(
                MarketPrice.market_name == market_name,
                MarketPrice.crop_type == crop,
                MarketPrice.price_date == price_date,
                MarketPrice.variety == variety
            ).first()
            
            if not existing:
                min_p = parse_price(record.get('min_price'))
                max_p = parse_price(record.get('max_price'))
                modal_p = parse_price(record.get('modal_price'))
                
                new_price = MarketPrice(
                    crop_type=crop,
                    market_name=market_name,
                    state=record_state,
                    district=record.get('district', 'Unknown'),
                    price_date=price_date,
                    min_price=min_p if min_p > 0 else None,
                    max_price=max_p if max_p > 0 else None,
                    modal_price=modal_p,
                    variety=variety,
                    unit="Rs/Quintal" # Default unit in AGMARKNET API is Rs/Quintal
                )
                db.add(new_price)
                added_count += 1
        except Exception as e:
            logger.error(f"Error parsing market record: {e}")
            continue
            
    if added_count > 0:
        try:
            db.commit()
            logger.info(f"Successfully added {added_count} new market price records for {crop.value}")
        except Exception as e:
            db.rollback()
            logger.error(f"Database error during market price sync: {e}")
            raise Exception("Failed to save market data to database")
