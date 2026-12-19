import urllib.request
import urllib.parse
import json
import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from app.core.config import settings
from app.models.profile import CropEnum
from app.services.market_data.base import MarketDataProvider

logger = logging.getLogger(__name__)

DATA_GOV_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070"

def get_crop_name_mapping(crop: CropEnum) -> str:
    if crop == CropEnum.arecanut:
        return "Arecanut"
    elif crop == CropEnum.paddy:
        return "Paddy(Dhan)(Common)"
    return crop.value

def parse_price(price_str: Any) -> float:
    try:
        if price_str is None or str(price_str).lower() == 'na':
            return 0.0
        return float(price_str)
    except (ValueError, TypeError):
        return 0.0

class AgmarknetProvider(MarketDataProvider):
    @property
    def provider_name(self) -> str:
        return "AgMARKNET / data.gov.in"

    @property
    def provider_url(self) -> str:
        return "https://data.gov.in"

    def is_available(self) -> bool:
        api_key = settings.DATA_GOV_IN_API_KEY
        if not api_key:
            return False
        url = f"https://api.data.gov.in/resource/{DATA_GOV_RESOURCE_ID}?api-key={urllib.parse.quote(api_key)}&format=json&limit=1"
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=3) as res:
                return res.status == 200
        except Exception:
            return False

    def _fetch_data(self, crop: CropEnum, state: str, limit: int = 500) -> List[Dict[str, Any]]:
        api_key = settings.DATA_GOV_IN_API_KEY
        if not api_key:
            logger.warning("DATA_GOV_IN_API_KEY is not configured; falling back to secondary market provider.")
            raise Exception("AgMARKNET API key not configured")
        commodity = get_crop_name_mapping(crop)
        url = f"https://api.data.gov.in/resource/{DATA_GOV_RESOURCE_ID}?api-key={urllib.parse.quote(api_key)}&format=json&filters[commodity]={urllib.parse.quote(commodity)}&limit={limit}"
        
        if state and state != "All":
            url += f"&filters[state]={urllib.parse.quote(state)}"
            
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=3) as response:
                if response.status == 200:
                    data = json.loads(response.read().decode('utf-8'))
                    return data.get('records', [])
                return []
        except Exception as e:
            logger.error(f"AgMARKNET API Error: {e}")
            raise Exception("AgMARKNET provider failed")

    def _normalize(self, record: Dict[str, Any], crop: CropEnum) -> Dict[str, Any]:
        date_str = record.get('arrival_date', '')
        try:
            price_date = datetime.strptime(date_str, "%d/%m/%Y").date()
        except ValueError:
            try:
                price_date = datetime.strptime(date_str, "%Y-%m-%d").date()
            except ValueError:
                price_date = datetime.utcnow().date()
                
        return {
            "crop": crop.value,
            "state": record.get('state', 'Unknown'),
            "district": record.get('district', 'Unknown'),
            "market": record.get('market', 'Unknown'),
            "variety": record.get('variety', 'Common'),
            "date": price_date.strftime("%Y-%m-%d"),
            "min_price": parse_price(record.get('min_price')),
            "max_price": parse_price(record.get('max_price')),
            "modal_price": parse_price(record.get('modal_price')),
            "unit": "Quintal",
            "source": self.provider_name,
            "source_url": self.provider_url
        }

    def get_latest_prices(self, crop: CropEnum, state: str, market: Optional[str] = None) -> List[Dict[str, Any]]:
        raw_records = self._fetch_data(crop, state, limit=100)
        normalized = [self._normalize(r, crop) for r in raw_records]
        if market and market != "All":
            normalized = [n for n in normalized if n['market'].lower() == market.lower()]
        return normalized

    def get_historical_prices(self, crop: CropEnum, state: str, market: Optional[str] = None, days: int = 180) -> List[Dict[str, Any]]:
        # For data.gov.in, without pagination we just grab latest 1000 and filter locally
        raw_records = self._fetch_data(crop, state, limit=1000)
        normalized = [self._normalize(r, crop) for r in raw_records]
        
        cutoff = datetime.utcnow().date() - timedelta(days=days)
        filtered = []
        for n in normalized:
            dt = datetime.strptime(n['date'], "%Y-%m-%d").date()
            if dt >= cutoff:
                if market and market != "All" and n['market'].lower() != market.lower():
                    continue
                filtered.append(n)
        return filtered
