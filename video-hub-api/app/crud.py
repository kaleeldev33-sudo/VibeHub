from sqlalchemy.orm import Session
from . import models, schemas
from .auth import get_password_hash  # <-- This is the key import

def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()

def create_user(db: Session, user: schemas.UserCreate):
    hashed_pw = get_password_hash(user.password) # <-- This fixes the 72 bytes error
    db_user = models.User(
        email=user.email, 
        username=user.username, 
        hashed_password=hashed_pw # <-- Save the hash, not plain password
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user