from pydantic_settings import BaseSettings
from urllib.parse import quote_plus
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "ASTRA AI"
    VERSION: str = "1.0.0"
    
    # Database Settings
    MYSQL_USER: str
    MYSQL_PASSWORD: str
    MYSQL_HOST: str
    MYSQL_PORT: int = 3306
    MYSQL_DATABASE: str
    
    # Auth Settings
    SECRET_KEY: str = "super_secret_key_change_me_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 1 week
    
    # Google OAuth
    GOOGLE_CLIENT_ID: str = "mock-google-client-id"
    GOOGLE_CLIENT_SECRET: str = "mock-google-client-secret"
    
    # API Keys
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-3.5-flash"
    WEATHER_API_KEY: Optional[str] = None
    DATA_GOV_IN_API_KEY: Optional[str] = None
    
    @property
    def DATABASE_URL(self) -> str:
        safe_password = quote_plus(self.MYSQL_PASSWORD)
        return f"mysql+pymysql://{self.MYSQL_USER}:{safe_password}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}"
        
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
