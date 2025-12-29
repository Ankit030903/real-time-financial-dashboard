from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):

    DATABASE_URL: str
    TIMESCALE_DATABASE_URL: str
    REDIS_URL: str | None = None


    SECRET_KEY: str="yT_fCv1E5tZ7gaUcy-4g0OwYhTi1JH739-MdXOFseAFShevR1ty1uHMB08GkmN-roZonpNsXKD-gP8mED7u2SEg"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

   
    GOOGLE_CLIENT_ID: str | None = None
    GOOGLE_CLIENT_SECRET: str | None = None
    GOOGLE_REDIRECT_URI:str | None = None

   
    OPENAI_API_KEY: str | None = None
    ANTHROPIC_API_KEY: str | None = None
    ALPHA_VANTAGE_API_KEY: str | None = None
    GEMINI_API_KEY: str | None = None

    FINNHUB_API_KEY: str | None = None

    DEBUG: bool = False

    class Config:
        env_file = ".env"
        extra = "allow"   


settings = Settings()



