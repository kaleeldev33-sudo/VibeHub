
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app import models, schemas
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/videos", tags=["Interactions"])


# 1. POST A COMMENT
@router.post("/{video_id}/comment", response_model=schemas.CommentOut)
def create_comment(
    video_id: int, 
    comment: schemas.CommentCreate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    
    new_comment = models.Comment(
        content=comment.content, 
        video_id=video_id, 
        owner_id=current_user.id
    )
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    return new_comment


# 2. GET ALL COMMENTS FOR A VIDEO
@router.get("/{video_id}/comments", response_model=List[schemas.CommentOut])
def get_comments(video_id: int, db: Session = Depends(get_db)):
    comments = db.query(models.Comment).filter(models.Comment.video_id == video_id).all()
    return comments


# 3. LIKE / UNLIKE TOGGLE
@router.post("/{video_id}/like")
def like_video(
    video_id: int, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    
    # Check if user already liked
    existing_like = db.query(models.Like).filter(
        models.Like.video_id == video_id, 
        models.Like.user_id == current_user.id
    ).first()
    
    if existing_like:
        db.delete(existing_like)  # Unlike
        db.commit()
        return {"detail": "Video unliked"}
    
    new_like = models.Like(video_id=video_id, user_id=current_user.id)
    db.add(new_like)
    db.commit()
    return {"detail": "Video liked"}


# 4. GET LIKE COUNT
@router.get("/{video_id}/likes")
def get_likes(video_id: int, db: Session = Depends(get_db)):
    count = db.query(models.Like).filter(models.Like.video_id == video_id).count()
    return {"likes": count}


# UPLOAD_DIR = "app/uploads/videos"
# os.makedirs(UPLOAD_DIR, exist_ok=True)

# @router.post("/upload", response_model=schemas.VideoOut)
# def upload_video(
#     title: str,
#     description: str,
#     category: str,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)  # <-- close bracket
# ):
#     # your upload logic
#     pass