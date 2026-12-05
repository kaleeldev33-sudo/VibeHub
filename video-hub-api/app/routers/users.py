from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from .. import models, schemas

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/{username}/videos", response_model=List[schemas.VideoOut])
def get_user_videos(username: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    videos = db.query(models.Video).filter(models.Video.owner_id == user.id).order_by(models.Video.created_at.desc()).all()
    for v in videos:
        v.owner_username = user.username
    return videos

@router.get("/{username}")
def get_user_profile(username: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"username": user.username, "is_verified": user.is_verified if hasattr(user, 'is_verified') else True}