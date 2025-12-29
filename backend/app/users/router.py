from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.users.models import User
from app.auth.utils import get_current_user

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me")
def get_current_user_info(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user information"""
    user = db.query(User).filter(User.email == current_user["email"]).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name
    }


@router.get("/")
def list_users(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all users (admin only in production)"""
    users = db.query(User).all()
    return users
