
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.users.models import User
from fastapi import HTTPException


from app.db.session import get_db
from app.portfolio.models import Portfolio, Holding
from app.auth.utils import get_current_user

router = APIRouter(prefix="/portfolios", tags=["Portfolios"])


class CreatePortfolioRequest(BaseModel):
    name: str


class AddHoldingRequest(BaseModel):
    symbol: str
    quantity: int

    

@router.post("/")
def create_portfolio(
    request: CreatePortfolioRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email = current_user.get("email")

    if not email:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    portfolio = Portfolio(
        name=request.name,
        user_id=user.id
    )

    db.add(portfolio)
    db.commit()
    db.refresh(portfolio)

    return {
        "id": portfolio.id,
        "name": portfolio.name,
        "created_at": portfolio.created_at
    }






@router.get("/")
def list_portfolios(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all portfolios for current user"""
    portfolios = db.query(Portfolio).all()
    return portfolios


@router.post("/{portfolio_id}/holdings")
def add_holding(
    portfolio_id: int,
    request: AddHoldingRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Add a holding to portfolio"""
    portfolio = db.query(Portfolio).filter(Portfolio.id == portfolio_id).first()
    
    if not portfolio:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    
    holding = Holding(
        symbol=request.symbol.upper(),
        quantity=request.quantity,
        portfolio_id=portfolio_id
    )
    
    db.add(holding)
    db.commit()
    db.refresh(holding)
    
    return {
        "id": holding.id,
        "symbol": holding.symbol,
        "quantity": holding.quantity
    }


@router.get("/{portfolio_id}/holdings")
def get_holdings(
    portfolio_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all holdings in a portfolio"""
    holdings = db.query(Holding).filter(
        Holding.portfolio_id == portfolio_id
    ).all()
    
    return holdings
