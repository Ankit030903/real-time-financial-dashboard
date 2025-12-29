from google import genai
from sqlalchemy.orm import Session
from app.core.config import settings
from app.market.models import MarketPrice
import numpy as np
from sqlalchemy.orm import Session
from app.db.session import get_db


client = genai.Client(api_key=settings.GEMINI_API_KEY)



async def process_natural_language_query(
    query: str,
    symbols: list[str],
    db: Session
):
    try:
        response = client.models.generate_content(
            model="models/gemini-2.5-flash",
            contents=f"""
You are a financial assistant.

User Question:
{query}

Stock Symbols: {symbols}

Give a clear and helpful financial response.
"""
        )

        return {
            "analysis": response.text,
            "sentiment": "neutral",
            "risk_level": "medium",
            "recommendations": []
        }

    except Exception as e:
        return {
            "analysis": f"AI Error: {str(e)}",
            "sentiment": "unknown",
            "risk_level": "unknown",
            "recommendations": []
        }



async def analyze_market_sentiment(symbol: str, db: Session):
    prices = (
        db.query(MarketPrice)
        .filter(MarketPrice.symbol == symbol)
        .order_by(MarketPrice.timestamp.desc())
        .limit(20)
        .all()
    )

    if not prices:
        return {
            "symbol": symbol,
            "sentiment": "neutral",
            "score": 0.5,
            "analysis": "No data available",
            "volatility": 0
        }

    values = [p.price for p in prices]
    change = (values[0] - values[-1]) / values[-1] * 100
    volatility = np.std(values)

    sentiment = "bullish" if change > 0 else "bearish"

    return {
        "symbol": symbol,
        "sentiment": sentiment,
        "score": round(abs(change) / 10, 2),
        "analysis": f"Price changed {change:.2f}% with volatility {volatility:.2f}",
        "volatility": volatility
    }



async def forecast_price(symbol: str, days: int, db: Session):
    prices = (
        db.query(MarketPrice)
        .filter(MarketPrice.symbol == symbol)
        .order_by(MarketPrice.timestamp.desc())
        .limit(30)
        .all()
    )

    if len(prices) < 5:
        return {
            "symbol": symbol,
            "predictions": [],
            "confidence": 0.0,
            "trend": "insufficient_data"
        }

    base_price = prices[0].price
    predictions = []

    for i in range(days):
        predicted = base_price * (1 + 0.005 * i)
        predictions.append({"day": i + 1, "price": round(predicted, 2)})

    return {
        "symbol": symbol,
        "predictions": predictions,
        "confidence": 0.65,
        "trend": "upward"
    }

