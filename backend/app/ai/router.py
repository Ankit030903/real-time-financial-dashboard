from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.ai.service import (
    process_natural_language_query,
    analyze_market_sentiment,
    forecast_price
)

router = APIRouter(prefix="/ai", tags=["AI"])


@router.post("/query")
async def ai_query(data: dict, db: Session = Depends(get_db)):
    return await process_natural_language_query(
        query=data["query"],
        symbols=data.get("symbols", []),
        db=db
    )


@router.get("/sentiment/{symbol}")
async def sentiment(symbol: str, db: Session = Depends(get_db)):
    return await analyze_market_sentiment(symbol, db)


@router.get("/forecast/{symbol}")
async def forecast(symbol: str, days: int = 7, db: Session = Depends(get_db)):
    return await forecast_price(symbol, days, db)

