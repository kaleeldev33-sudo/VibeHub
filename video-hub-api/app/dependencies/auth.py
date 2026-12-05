# from fastapi import Depends, HTTPException
# from jose import jwt
# from sqlalchemy.orm import Session
# from fastapi.security import OAuth2PasswordBearer
# from app.database import get_db
# from app import models

# SECRET_KEY = "VH_LOCKED_SECRET_2026_VIBEHUB"
# ALGORITHM = "HS256"
# oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
#     try:
#         payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
#         username = payload.get("sub")
#         user_id = payload.get("user_id")
#         if username is None:
#             raise HTTPException(status_code=401, detail="Invalid token")
#     except:
#         raise HTTPException(status_code=401, detail="Invalid token")
    
#     user = db.query(models.User).filter(models.User.id==user_id).first()
#     if not user:
#         user = db.query(models.User).filter(models.User.username==username).first()
#     if not user:
#         raise HTTPException(status_code=401, detail="User not found")
#     return user


from fastapi import Depends, HTTPException
from jose import jwt
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordBearer
from app.database import get_db
from app import models

SECRET_KEY = "VH_LOCKED_SECRET_2026_VIBEHUB"
ALGORITHM = "HS256"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        user_id = payload.get("user_id")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = db.query(models.User).filter(models.User.id==user_id).first()
    if not user:
        user = db.query(models.User).filter(models.User.username==username).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user