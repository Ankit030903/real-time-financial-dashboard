from fastapi import APIRouter, Request, Depends
from fastapi.responses import RedirectResponse
from authlib.integrations.starlette_client import OAuth
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.users.models import User
from app.auth.utils import create_access_token

router = APIRouter(prefix="/auth", tags=["Auth"])

oauth = OAuth()

oauth.register(
    name="google",
    client_id=settings.GOOGLE_CLIENT_ID,
    client_secret=settings.GOOGLE_CLIENT_SECRET,
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile"},
)

# ✅ STEP 1: Google Login
@router.get("/google/login")
async def google_login(request: Request):
    redirect_uri = "http://127.0.0.1:8000/auth/google/callback"
    
    return await oauth.google.authorize_redirect(
        request,
        redirect_uri,
        prompt="select_account"
    )

# ✅ STEP 2: Google Callback
@router.get("/google/callback")
async def google_callback(request: Request, db: Session = Depends(get_db)):
    token = await oauth.google.authorize_access_token(request)
    
    user_info = token["userinfo"]
    email = user_info["email"]
    name = user_info.get("name")
    
    # Check if user exists, if not create
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(email=email, name=name)
        db.add(user)
        db.commit()
        db.refresh(user)
    
    # Create JWT token
    jwt_token = create_access_token({"sub": user.email})
    
    # Redirect to frontend with token
    return RedirectResponse(
        url=f"http://localhost:5173/login?token={jwt_token}"
    )





