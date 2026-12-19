from app.models.user import User
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy.dialects.mysql import insert

from app.models.profile import CropEnum
from app.models.market import MarketPrice
from app.services.market_data.base import MarketDataProvider
from app.services.market_data.agmarknet_provider import AgmarknetProvider
from app.services.market_data.secondary_provider import MandiApiProvider

logger = logging.getLogger(__name__)

class MarketService:
    def __init__(self, db: Session):
        self.db = db
        # Provider fallback order
        self.providers: List[MarketDataProvider] = [
            AgmarknetProvider(),
            MandiApiProvider()
        ]

    def get_providers_status(self) -> List[Dict[str, str]]:
        # Avoid blocking network calls just to check status.
        # Return assumed status based on fallback logic or just mark as checking/unknown
        status = []
        for p in self.providers:
            status.append({
                "name": p.provider_name,
                "status": "unknown (lazy)"
            })
        return status

    def _upsert_to_db(self, records: List[Dict[str, Any]], crop: CropEnum):
        """Save normalized records to MySQL cache using upsert."""
        if not records:
            return
            
        added_count = 0
        for r in records:
            try:
                price_date = datetime.strptime(r['date'], "%Y-%m-%d").date()
                
                # Check existence
                existing = self.db.query(MarketPrice).filter(
                    MarketPrice.crop_type == crop,
                    MarketPrice.state == r['state'],
                    MarketPrice.market_name == r['market'],
                    MarketPrice.variety == r['variety'],
                    MarketPrice.price_date == price_date
                ).first()
                
                if not existing:
                    new_price = MarketPrice(
                        crop_type=crop,
                        market_name=r['market'],
                        state=r['state'],
                        district=r['district'],
                        price_date=price_date,
                        min_price=r['min_price'],
                        max_price=r['max_price'],
                        modal_price=r['modal_price'],
                        variety=r['variety'],
                        unit=r['unit'],
                        source=r['source'],
                        source_url=r['source_url']
                    )
                    self.db.add(new_price)
                    added_count += 1
            except Exception as e:
                logger.error(f"Error upserting record: {e}")
                
        if added_count > 0:
            try:
                self.db.commit()
                logger.info(f"Upserted {added_count} records to DB cache.")
            except Exception as e:
                self.db.rollback()
                logger.error(f"Failed to commit DB cache: {e}")

    def fetch_market_data(self, crop: CropEnum, state: str, market: str, days: int, force_refresh: bool = False) -> Dict[str, Any]:
        """
        Checks cache freshness first unless force_refresh is requested.
        Synchronizes with external providers only when cache is stale or empty.
        """
        records = None
        active_provider = None
        
        # 1. Query local DB cache
        cutoff = datetime.utcnow().date() - timedelta(days=days)
        cache_query = self.db.query(MarketPrice).filter(
            MarketPrice.crop_type == crop,
            MarketPrice.price_date >= cutoff
        )
        if state and state != "All":
            cache_query = cache_query.filter(MarketPrice.state == state)
        if market and market != "All":
            cache_query = cache_query.filter(MarketPrice.market_name == market)
            
        db_records = cache_query.order_by(MarketPrice.price_date.asc()).all()
        
        # If cache exists and not forcing refresh, use cache directly
        if db_records and not force_refresh:
            active_provider = f"MySQL Cache ({db_records[-1].source or 'AgMARKNET'})"
            records = [
                {
                    "crop": r.crop_type.value,
                    "state": r.state,
                    "district": r.district,
                    "market": r.market_name,
                    "variety": r.variety,
                    "date": r.price_date.strftime("%Y-%m-%d"),
                    "min_price": r.min_price,
                    "max_price": r.max_price,
                    "modal_price": r.modal_price,
                    "unit": r.unit,
                    "source": r.source,
                    "source_url": r.source_url
                } for r in db_records
            ]

        # 2. Synchronize with external providers if cache empty or force_refresh is requested
        if not records:
            for provider in self.providers:
                try:
                    res = provider.get_historical_prices(crop, state, market, days)
                    if res and len(res) > 0:
                        records = res
                        active_provider = provider.provider_name
                        self._upsert_to_db(records, crop)
                        break
                except Exception as e:
                    logger.warning(f"{provider.provider_name} failed: {e}")
                    continue

        # 3. If external providers failed during refresh, fall back to any existing cached records
        if not records and db_records:
            active_provider = "Cached market observations"
            records = [
                {
                    "crop": r.crop_type.value,
                    "state": r.state,
                    "district": r.district,
                    "market": r.market_name,
                    "variety": r.variety,
                    "date": r.price_date.strftime("%Y-%m-%d"),
                    "min_price": r.min_price,
                    "max_price": r.max_price,
                    "modal_price": r.modal_price,
                    "unit": r.unit,
                    "source": r.source,
                    "source_url": r.source_url
                } for r in db_records
            ]

        if not records:
            return {
                "data_available": False,
                "message": f"No matching recent market observations were found for {crop.value} in {state}." if state != "All" else "Market data temporarily unavailable.",
                "providers": self.get_providers_status(),
                "records": []
            }

        return {
            "data_available": True,
            "provider": active_provider,
            "records": records,
            "providers": self.get_providers_status()
        }
