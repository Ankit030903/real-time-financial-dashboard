from pydantic import BaseModel
from datetime import datetime

class MarketPriceCreate(BaseModel):
    symbol: str
    price: float
    volume: int | None = None

class MarketPriceResponse(BaseModel):
    symbol: str
    price: float
    volume: int | None
    timestamp: datetime

    class Config:
        from_attributes = True
