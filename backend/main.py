from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware
from app.auth.google import router as google_router
from app.users.router import router as user_router
from app.market.router import router as market_router
from app.portfolio.router import router as portfolio_router
from fastapi import FastAPI
from app.ai.router import router as ai_router
from app.market.router import router as market_router
from app.users.models import User
from app.portfolio.models import Portfolio, Holding



app = FastAPI(title="FinnTrade API")


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.add_middleware(
    SessionMiddleware,
    secret_key="super-secret-session-key-change-this-in-production",
    same_site="lax",
    https_only=False
)


app.include_router(google_router)
app.include_router(user_router)
app.include_router(market_router, prefix="/market")
app.include_router(portfolio_router)
app.include_router(ai_router)
app.include_router(market_router)




from app.market.finnhub_websockets import finnhub_websocket_endpoint

@app.websocket("/market/ws/{symbol}")
async def websocket_market(websocket: WebSocket, symbol: str):
    await finnhub_websocket_endpoint(websocket, symbol)




from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.db.session import get_db, get_timescale_db
from app.auth.utils import get_current_user

class QueryRequest(BaseModel):
    query: str
    symbols: list[str] | None = None

@app.post("/ai/query")
async def ai_query(
    request: QueryRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Natural language AI query"""
    try:
        
        return {
            "analysis": f"Based on current market conditions for {request.symbols}, here's my analysis: The market shows moderate volatility with mixed signals. Technical indicators suggest cautious optimism.",
            "sentiment": "neutral",
            "risk_level": "medium",
            "recommendations": [
                "Monitor daily price movements closely",
                "Consider diversifying your portfolio",
                "Set stop-loss orders to manage risk"
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/ai/sentiment/{symbol}")
async def get_sentiment(
    symbol: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_timescale_db)
):
    """Get market sentiment for a symbol"""
    try:
        from app.market.models import MarketPrice
        import numpy as np
        
       
        recent_prices = db.query(MarketPrice).filter(
            MarketPrice.symbol == symbol.upper()
        ).order_by(MarketPrice.timestamp.desc()).limit(50).all()
        
        if not recent_prices:
            return {
                "symbol": symbol,
                "sentiment": "neutral",
                "score": 0.5,
                "analysis": "Insufficient data for analysis",
                "volatility": 0.0
            }
        
        
        prices = [p.price for p in reversed(recent_prices)]
        price_change = (prices[-1] - prices[0]) / prices[0] * 100
        volatility = np.std(prices) / np.mean(prices) * 100
        
        
        if price_change > 2:
            sentiment = "bullish"
            score = min(0.5 + (price_change / 20), 1.0)
        elif price_change < -2:
            sentiment = "bearish"
            score = max(0.5 - (abs(price_change) / 20), 0.0)
        else:
            sentiment = "neutral"
            score = 0.5
        
        analysis = f"{symbol} has shown a {price_change:.2f}% change with {volatility:.2f}% volatility. Market sentiment is {sentiment}."
        
        return {
            "symbol": symbol,
            "sentiment": sentiment,
            "score": score,
            "analysis": analysis,
            "volatility": volatility
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/ai/forecast/{symbol}")
async def get_forecast(
    symbol: str,
    days: int = 7,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_timescale_db)
):
    """Get price forecast for a symbol"""
    try:
        from app.market.models import MarketPrice
        import numpy as np
        
        # Fetch historical data
        historical = db.query(MarketPrice).filter(
            MarketPrice.symbol == symbol.upper()
        ).order_by(MarketPrice.timestamp.desc()).limit(50).all()
        
        if len(historical) < 10:
            return {
                "symbol": symbol,
                "predictions": [],
                "confidence": 0.0,
                "trend": "insufficient_data"
            }
        
        prices = [p.price for p in reversed(historical)]
        
        
        ma_7 = np.mean(prices[-7:])
        ma_14 = np.mean(prices[-14:])
        
        
        if ma_7 > ma_14:
            trend = "upward"
            forecast_direction = 1.01
        else:
            trend = "downward"
            forecast_direction = 0.99
        
        
        last_price = prices[-1]
        predictions = []
        
        for i in range(days):
            predicted_price = last_price * (forecast_direction ** (i + 1))
            predictions.append({
                "day": i + 1,
                "price": round(predicted_price, 2)
            })
        
        return {
            "symbol": symbol,
            "predictions": predictions,
            "confidence": 0.65,
            "trend": trend
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



@app.get("/")
def root():
    return {"status": "FinSight Engine", "version": "1.0.0"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}




