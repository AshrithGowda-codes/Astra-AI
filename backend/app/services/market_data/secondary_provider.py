import urllib.request
import urllib.parse
import json
import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from app.models.profile import CropEnum
from app.services.market_data.base import MarketDataProvider

logger = logging.getLogger(__name__)

def get_crop_name_mapping(crop: CropEnum) -> str:
    # Secondary provider specific spellings
    if crop == CropEnum.arecanut:
        return "Arecanut(Betelnut/Supari)"
    elif crop == CropEnum.paddy:
        return "Paddy(Common)"
    return crop.value

class MandiApiProvider(MarketDataProvider):
    @property
    def provider_name(self) -> str:
        return "Mandi API (Community)"

    @property
    def provider_url(self) -> str:
        return "https://mandi-api.onrender.com"

    def is_available(self) -> bool:
        url = f"{self.provider_url}/v1/prices?state=Karnataka&limit=1"
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=3) as res:
                return res.status == 200
        except Exception:
            return False

    def _fetch_data(self, crop: CropEnum, state: str) -> List[Dict[str, Any]]:
        commodity = get_crop_name_mapping(crop)
        url = f"{self.provider_url}/v1/prices?commodity={urllib.parse.quote(commodity)}"
        
        if state and state != "All":
            url += f"&state={urllib.parse.quote(state)}"
            
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=3) as response:
                if response.status == 200:
                    data = json.loads(response.read().decode('utf-8'))
                    return data.get('data', [])
                return []
        except Exception as e:
            logger.error(f"Secondary API Error: {e}")
            raise Exception("Secondary provider failed")

    def _normalize(self, record: Dict[str, Any], crop: CropEnum) -> Dict[str, Any]:
        date_str = record.get('arrival_date', '')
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
            "min_price": float(record.get('min_price') or 0.0),
            "max_price": float(record.get('max_price') or 0.0),
            "modal_price": float(record.get('modal_price') or 0.0),
            "unit": "Quintal",
            "source": self.provider_name,
            "source_url": self.provider_url
        }

    def get_latest_prices(self, crop: CropEnum, state: str, market: Optional[str] = None) -> List[Dict[str, Any]]:
        raw_records = self._fetch_data(crop, state)
        normalized = [self._normalize(r, crop) for r in raw_records]
        if market and market != "All":
            normalized = [n for n in normalized if n['market'].lower() == market.lower()]
        return normalized

    def get_historical_prices(self, crop: CropEnum, state: str, market: Optional[str] = None, days: int = 180) -> List[Dict[str, Any]]:
        # The secondary provider mostly returns latest prices by default unless parameterized for history
        # We'll pull what it has and filter by date.
        raw_records = self._fetch_data(crop, state)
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
