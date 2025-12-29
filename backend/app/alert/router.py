from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.auth.utils import get_current_user
from app.alerts.models import Alert

router = APIRouter(prefix="/alerts", tags=["Alerts"])

@router.post("/")
def create_alert(
    data: dict,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    alert = Alert(
        user_id=user["id"],
        symbol=data["symbol"],
        target_price=data["price"]
    )

    db.add(alert)
    db.commit()
    db.refresh(alert)

    return {"message": "Alert created successfully"}
