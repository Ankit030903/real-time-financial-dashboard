from sqlalchemy import Column, String, Float, DateTime
from app.db.session import Base
from sqlalchemy.sql import func

class MarketPrice(Base):
    __tablename__ = "market_prices"

    symbol = Column(String, primary_key=True)
    timestamp = Column(DateTime(timezone=True), primary_key=True, server_default=func.now())
    price = Column(Float, nullable=False)

