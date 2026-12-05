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

# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session
# from passlib.context import CryptContext
# from jose import jwt
# from datetime import datetime, timedelta
# import os

# from app.database import get_db
# from app import models, schemas

# router = APIRouter(prefix="/auth", tags=["Auth"])

# pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
# SECRET_KEY = "VH_LOCKED_SECRET_2026_VIBEHUB"
# ALGORITHM = "HS256"

# def get_password_hash(password):
#     return pwd_context.hash(password)

# def verify_password(plain, hashed):
#     return pwd_context.verify(plain, hashed)

# def create_token(data: dict):
#     to_encode = data.copy()
#     expire = datetime.utcnow() + timedelta(days=7)
#     to_encode.update({"exp": expire})
#     return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# @router.post("/register", response_model=schemas.Token)
# def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
#     exists = db.query(models.User).filter((models.User.username==user.username)|(models.User.email==user.email)).first()
#     if exists:
#         raise HTTPException(status_code=400, detail="Username or email already exists")
    
#     # VH LOCKED - use password_hash (NOT hashed_password)
#     db_user = models.User(
#         username=user.username,
#         email=user.email,
#         password_hash=get_password_hash(user.password),  # <-- FIXED HERE
#         bio="",
#         avatar_url=""
#     )
#     db.add(db_user)
#     db.commit()
#     db.refresh(db_user)
    
#     token = create_token({"sub": db_user.username, "user_id": db_user.id})
#     return {"access_token": token, "token_type": "bearer", "username": db_user.username}

# @router.post("/login", response_model=schemas.Token)
# def login(data: dict, db: Session = Depends(get_db)):
#     # data = {"username": "...", "password": "..."} or email
#     identifier = data.get("username") or data.get("email")
#     password = data.get("password")
    
#     user = db.query(models.Username).filter((models.Username.username==identifier)|(models.User.email==identifier)).first()
#     if not user or not verify_password(password, user.password_hash):  # <-- FIXED HERE TOO
#         raise HTTPException(status_code=401, detail="Invalid credentials")
    
#     token = create_token({"sub": user.username, "user_id": user.id})
#     return {"access_token": token, "token_type": "bearer", "username": user.username}





# from fastapi import APIRouter, Depends, HTTPException
# from fastapi.security import OAuth2PasswordRequestForm
# from sqlalchemy.orm import Session
# from sqlalchemy import or_
# from app.database import get_db
# from app import models
# from app.core.security import create_access_token, verify_password, get_password_hash

# router = APIRouter(prefix="/auth", tags=["auth"])

# @router.post("/register")
# def register(user_data: dict, db: Session = Depends(get_db)):
#     # check if exists
#     existing = db.query(models.User).filter(
#         or_(models.User.username == user_data.get("username"), models.User.email == user_data.get("email"))
#     ).first()
#     if existing:
#         raise HTTPException(status_code=400, detail="User already exists")
    
#     new_user = models.User(
#         username=user_data.get("username"),
#         email=user_data.get("email"),
#         hashed_password=get_password_hash(user_data.get("password"))
#     )
#     db.add(new_user)
#     db.commit()
#     db.refresh(new_user)
#     return {"id": new_user.id, "username": new_user.username, "email": new_user.email}

# @router.post("/login")
# def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
#     user = db.query(models.User).filter(
#         or_(models.User.username == form_data.username, models.User.email == form_data.username)
#     ).first()
    
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
    
#     if not verify_password(form_data.password, user.hashed_password):
#         raise HTTPException(status_code=401, detail="Invalid password")
    
#     access_token = create_access_token(data={"sub": str(user.id)})
#     return {"access_token": access_token, "token_type": "bearer", "user_id": user.id, "username": user.username}