# ============================================
# app/market/router.py (UPDATED WITH WEBSOCKET)
# ============================================
from fastapi import APIRouter, Depends, Query, WebSocket
from sqlalchemy.orm import Session
from sqlalchemy.orm import Session

from app.db.session import get_timescale_db
from app.market.models import MarketPrice
from app.market.schemas import MarketPriceResponse
from app.market.service import ingest_live_market_data
from app.market.finnhub_websockets import  finnhub_websocket_endpoint

router = APIRouter(tags=["Market"])


@router.post("/ingest/live")
def ingest_live_data(
    symbol: str = Query(..., example="AAPL"),
    db: Session = Depends(get_timescale_db),
):
    record = ingest_live_market_data(db, symbol)
    return {
        "symbol": record.symbol,
        "price": record.price,
        "timestamp": record.timestamp,
    }


@router.get("/prices/{symbol}", response_model=list[MarketPriceResponse])
def get_prices(
    symbol: str,
    db: Session = Depends(get_timescale_db),
):
    return (
        db.query(MarketPrice)
        .filter(MarketPrice.symbol == symbol.upper())
        .order_by(MarketPrice.timestamp.desc())
        .limit(50)
        .all()
    )


# @router.websocket("/ws/{symbol}")
# async def market_websocket(websocket: WebSocket, symbol: str):
#     await finnhub_websocket_endpoint(websocket, symbol)

