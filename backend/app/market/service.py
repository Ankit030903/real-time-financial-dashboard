from app.market.models import MarketPrice
from datetime import datetime
import random

def ingest_live_market_data(db, symbol: str):
    price = round(random.uniform(150, 250), 2)

    record = MarketPrice(
        symbol=symbol.upper(),
        price=price,
        timestamp=datetime.utcnow()
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return record




