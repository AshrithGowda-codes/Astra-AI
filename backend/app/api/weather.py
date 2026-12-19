from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from app.core.config import settings
import requests
import urllib.parse
from datetime import datetime
import time

router = APIRouter()
WEATHER_API_KEY = settings.WEATHER_API_KEY

class WeatherForecast(BaseModel):
    time: str
    temperature_c: float
    condition: str

class WeatherResponse(BaseModel):
    location: Optional[str] = None
    temperature_c: Optional[float] = None
    condition: Optional[str] = None
    humidity: Optional[int] = None
    wind_speed: Optional[float] = None
    precipitation: Optional[float] = None
    forecast: List[WeatherForecast] = []
    observation_time: Optional[str] = None
    is_live: bool
    message: Optional[str] = None

# In-memory weather cache: (location.lower()) -> (timestamp, WeatherResponse)
_WEATHER_CACHE = {}
_WEATHER_CACHE_TTL = 300  # 5 minutes

@router.get("/current", response_model=WeatherResponse)
def get_current_weather(location: Optional[str] = None):
    if not location or not location.strip():
        return WeatherResponse(
            is_live=False, 
            message="No location specified. Please update your profile or specify a location to view weather."
        )

    clean_loc = location.strip()
    cache_key = clean_loc.lower()
    now = time.time()

    if cache_key in _WEATHER_CACHE:
        cached_time, cached_res = _WEATHER_CACHE[cache_key]
        if now - cached_time < _WEATHER_CACHE_TTL:
            return cached_res

    if not WEATHER_API_KEY or WEATHER_API_KEY == "your_weather_api_key":
        return WeatherResponse(is_live=False, message="Live weather data temporarily unavailable.")

    # Encode query safely
    encoded_loc = urllib.parse.quote(clean_loc)
    url = f"http://api.openweathermap.org/data/2.5/weather?q={encoded_loc}&appid={WEATHER_API_KEY}&units=metric"
    forecast_url = f"http://api.openweathermap.org/data/2.5/forecast?q={encoded_loc}&appid={WEATHER_API_KEY}&units=metric"
    
    try:
        response = requests.get(url, timeout=5)
        if response.status_code == 404:
            return WeatherResponse(is_live=False, message=f"Location '{clean_loc}' not found.")
        elif response.status_code == 429:
            return WeatherResponse(is_live=False, message="Weather provider rate limit exceeded. Please try again later.")
        elif response.status_code == 401:
            return WeatherResponse(is_live=False, message="Weather service authentication error.")
        
        response.raise_for_status()
        data = response.json()
        
        # Extract precipitation (rain or snow in last 1h)
        precipitation = 0.0
        if "rain" in data and "1h" in data["rain"]:
            precipitation = data["rain"]["1h"]
        elif "snow" in data and "1h" in data["snow"]:
            precipitation = data["snow"]["1h"]

        # Fetch forecast
        forecast_list = []
        try:
            f_res = requests.get(forecast_url, timeout=5)
            if f_res.status_code == 200:
                f_data = f_res.json()
                for item in f_data.get("list", [])[:4]:  # Get next 4 intervals (12 hours)
                    forecast_list.append(WeatherForecast(
                        time=item.get("dt_txt"),
                        temperature_c=item["main"]["temp"],
                        condition=item["weather"][0]["description"].title()
                    ))
        except Exception:
            pass  # ignore forecast failure if current weather succeeded
            
        result = WeatherResponse(
            location=data["name"],
            temperature_c=data["main"]["temp"],
            condition=data["weather"][0]["description"].title(),
            humidity=data["main"]["humidity"],
            wind_speed=data["wind"]["speed"],
            precipitation=precipitation,
            forecast=forecast_list,
            observation_time=datetime.utcnow().isoformat() + "Z",
            is_live=True
        )
        _WEATHER_CACHE[cache_key] = (now, result)
        return result
    except requests.exceptions.Timeout:
        return WeatherResponse(is_live=False, message="Weather data request timed out. Please try again.")
    except Exception as e:
        return WeatherResponse(is_live=False, message="Live weather data temporarily unavailable.")
