from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from app.database import get_db
from app import models

router = APIRouter(prefix="/auth", tags=["Auth"])

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "VH_LOCKED_SECRET_2026_VIBEHUB"
ALGORITHM = "HS256"

def get_password_hash(p): return pwd_context.hash(p)
def verify_password(plain, hashed): return pwd_context.verify(plain, hashed)

def create_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

@router.post("/register")
async def register(request: Request, db: Session = Depends(get_db)):
    body = await request.json()
    username = body.get("username")
    email = body.get("email")
    password = body.get("password")
    
    if not username or not password:
        raise HTTPException(status_code=400, detail="Missing fields")
    
    exists = db.query(models.User).filter((models.User.username==username)|(models.User.email==email)).first()
    if exists:
        raise HTTPException(status_code=400, detail="Username or email already exists")
    
    db_user = models.User(
        username=username,
        email=email,
        password_hash=get_password_hash(password),
        bio="",
        avatar_url=""
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    token = create_token({"sub": db_user.username, "user_id": db_user.id})
    return {"access_token": token, "token_type": "bearer", "username": db_user.username}

@router.post("/login")
async def login(request: Request, db: Session = Depends(get_db)):
    # ACCEPT BOTH JSON and FORM to kill 422
    try:
        body = await request.json()
    except:
        form = await request.form()
        body = dict(form)

    identifier = body.get("username") or body.get("email")
    password = body.get("password")

    if not identifier or not password:
        raise HTTPException(status_code=422, detail="Username and password required")

    user = db.query(models.User).filter((models.User.username==identifier)|(models.User.email==identifier)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if not verify_password(password, user.password_hash):
        raise HTTPException(status_code=401, detail="Wrong password")

    token = create_token({"sub": user.username, "user_id": user.id})
    return {"access_token": token, "token_type": "bearer", "username": user.username}

# --- ADDED FOR MESSAGES ONLY - AUTH LOGIC UNTOUCHED ---


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user
