from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from datetime import date
from app.models.profile import CropEnum

class MarketDataProvider(ABC):
    @property
    @abstractmethod
    def provider_name(self) -> str:
        pass
        
    @property
    @abstractmethod
    def provider_url(self) -> str:
        pass

    @abstractmethod
    def is_available(self) -> bool:
        """Ping the provider to check if it's currently online."""
        pass

    @abstractmethod
    def get_latest_prices(
        self, crop: CropEnum, state: str, market: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Returns normalized list of latest price dicts.
        Required fields in dict:
        - crop
        - state
        - district
        - market
        - variety
        - date
        - min_price
        - modal_price
        - max_price
        - unit
        - source
        - source_url
        """
        pass

    @abstractmethod
    def get_historical_prices(
        self, crop: CropEnum, state: str, market: Optional[str] = None, days: int = 180
    ) -> List[Dict[str, Any]]:
        pass
