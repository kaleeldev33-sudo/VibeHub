from fastapi import APIRouter, Depends, HTTPException, Form, File, UploadFile
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, date
import os
import cloudinary
import cloudinary.uploader

from app import models, schemas
from app.database import get_db
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/videos", tags=["Videos"])

cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True
)

def enrich_video(v, db: Session, current_user=None):
    owner = db.query(models.User).filter(models.User.id == v.owner_id).first()
    avatar = ""
    if owner:
        avatar = getattr(owner, "avatar_url", "") or getattr(owner, "profile_pic", "") or ""
        if avatar and not avatar.startswith("http") and not avatar.startswith("data:"):
            avatar = f"http://127.0.0.1:8000{avatar if avatar.startswith('/') else '/' + avatar}"
    v.owner_username = owner.username if owner else "Unknown"
    v.avatar_url = avatar
    v.owner_avatar_url = avatar
    v.profile_pic = avatar
    try:
        v.owner_avatar = avatar
    except:
        pass
    v.is_saved = False
    v.is_liked = False
    if current_user:
        try:
            SavedModel = getattr(models, "Saved", None) or getattr(models, "Save", None)
            if SavedModel:
                s = db.query(SavedModel).filter(SavedModel.user_id == current_user.id, SavedModel.video_id == v.id).first()
                v.is_saved = bool(s)
            like = db.query(models.Like).filter(models.Like.user_id == current_user.id, models.Like.video_id == v.id).first()
            v.is_liked = bool(like)
        except:
            pass
    try:
        v.__dict__["owner"] = None
    except:
        pass
    return v

@router.post("/upload", response_model=schemas.VideoOut)
async def upload_video(
    title: str = Form(...),
    description: str = Form(""),
    category: schemas.CategoryEnum = Form(...),
    sound_name: str = Form("Original sound"),
    sound_url: str = Form(""),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if not file.content_type or not file.content_type.startswith("video/"):
        raise HTTPException(status_code=400, detail="File must be a video")
    if not os.getenv("CLOUDINARY_CLOUD_NAME"):
        raise HTTPException(status_code=500, detail="Cloudinary not configured")
    try:
        result = cloudinary.uploader.upload(
            file.file,
            resource_type="video",
            folder="vibehub/videos"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cloudinary upload failed: {str(e)}")
    full_url = result.get("secure_url")
    db_video = models.Video(
        title=title, description=description, category=category,
        video_url=full_url, sound_name=sound_name, sound_url=sound_url,
        owner_id=current_user.id, view_count=0, like_count=0, comment_count=0, is_promoted=0
    )
    db.add(db_video)
    db.commit()
    db.refresh(db_video)
    return enrich_video(db_video, db, current_user)

@router.get("", response_model=List[schemas.VideoOut])
@router.get("/", response_model=List[schemas.VideoOut])
def get_all_videos(db: Session = Depends(get_db)):
    videos = db.query(models.Video).order_by(models.Video.is_promoted.desc(), models.Video.created_at.desc()).all()
    return [enrich_video(v, db, None) for v in videos]

@router.get("/feed", response_model=List[schemas.VideoOut])
def get_feed(db: Session = Depends(get_db)):
    videos = db.query(models.Video).order_by(models.Video.is_promoted.desc(), models.Video.created_at.desc()).all()
    return [enrich_video(v, db, None) for v in videos]

@router.get("/user/{username}", response_model=List[schemas.VideoOut])
def get_videos_by_username(username: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    videos = db.query(models.Video).filter(models.Video.owner_id == user.id).order_by(models.Video.created_at.desc()).all()
    return [enrich_video(v, db, None) for v in videos]

@router.get("/saved", response_model=List[schemas.VideoOut])
def get_saved_videos(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    SavedModel = getattr(models, "Saved", None) or getattr(models, "Save", None)
    if not SavedModel:
        return []
    saved = db.query(SavedModel).filter(SavedModel.user_id == current_user.id).all()
    ids = [s.video_id for s in saved]
    if not ids:
        return []
    videos = db.query(models.Video).filter(models.Video.id.in_(ids)).all()
    return [enrich_video(v, db, current_user) for v in videos]

@router.post("/{video_id}/save")
def save_video(video_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    SavedModel = getattr(models, "Saved", None) or getattr(models, "Save", None)
    if not SavedModel:
        raise HTTPException(status_code=500, detail="Saved model not added - add Saved to models.py")
    existing = db.query(SavedModel).filter(SavedModel.user_id == current_user.id, SavedModel.video_id == video_id).first()
    if existing:
        return {"ok": True, "saved": True, "save_count": getattr(video, "save_count", 0) or 0}
    db.add(SavedModel(user_id=current_user.id, video_id=video_id))
    if hasattr(video, "save_count"):
        video.save_count = (video.save_count or 0) + 1
    if hasattr(video, "saves"):
        video.saves = (video.saves or 0) + 1
    db.commit()
    return {"ok": True, "saved": True, "save_count": getattr(video, "save_count", 0) or 0}

@router.delete("/{video_id}/save")
def unsave_video(video_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    SavedModel = getattr(models, "Saved", None) or getattr(models, "Save", None)
    if SavedModel:
        existing = db.query(SavedModel).filter(SavedModel.user_id == current_user.id, SavedModel.video_id == video_id).first()
        if existing:
            db.delete(existing)
            if video and hasattr(video, "save_count"):
                video.save_count = max(0, (video.save_count or 0) - 1)
            if video and hasattr(video, "saves"):
                video.saves = max(0, (video.saves or 0) - 1)
            db.commit()
    return {"ok": True, "saved": False}

@router.post("/{video_id}/unsave")
def unsave_alias(video_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return unsave_video(video_id, db, current_user)

@router.post("/{video_id}/like")
@router.post("/{video_id}/likes")
def like_video(video_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    existing = db.query(models.Like).filter(models.Like.user_id==current_user.id, models.Like.video_id==video_id).first()
    if existing:
        db.delete(existing)
        video.like_count = max(0, (video.like_count or 1) - 1)
        liked = False
    else:
        db.add(models.Like(user_id=current_user.id, video_id=video_id))
        video.like_count = (video.like_count or 0) + 1
        liked = True
    db.commit()
    db.refresh(video)
    return {"likes": video.like_count, "like_count": video.like_count, "liked": liked}

@router.get("/{video_id}/likes")
def get_likes(video_id: int, db: Session = Depends(get_db)):
    count = db.query(models.Like).filter(models.Like.video_id==video_id).count()
    return {"like_count": count, "likes": count}

@router.get("/{video_id}/comments")
def get_comments(video_id: int, db: Session = Depends(get_db)):
    comments = db.query(models.Comment).filter(models.Comment.video_id==video_id).order_by(models.Comment.created_at.asc()).all()
    result = []
    for c in comments:
        user = db.query(models.User).filter(models.User.id==c.user_id).first()
        avatar = ""
        if user:
            avatar = getattr(user, "avatar_url", "") or getattr(user, "profile_pic", "") or ""
            if avatar and not avatar.startswith("http"):
                avatar = f"http://127.0.0.1:8000{avatar if avatar.startswith('/') else '/' + avatar}"
        result.append({"id": c.id, "text": c.text, "username": user.username if user else "Unknown", "user_id": c.user_id, "avatar_url": avatar, "created_at": c.created_at})
    return result

@router.post("/{video_id}/comment")
@router.post("/{video_id}/comments")
def add_comment(video_id: int, comment: dict, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    text = comment.get("text") or comment.get("content") or ""
    if not text.strip():
        raise HTTPException(status_code=400, detail="Comment cannot be empty")
    new = models.Comment(text=text.strip(), user_id=current_user.id, video_id=video_id)
    db.add(new)
    video.comment_count = (video.comment_count or 0) + 1
    db.commit()
    db.refresh(new)
    return {"status":"ok", "id": new.id, "text": new.text, "username": current_user.username}

@router.post("/{video_id}/view")
def add_view(video_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        return {"view_count": 0}
    video.view_count = (video.view_count or 0) + 1
    today_start = datetime.combine(date.today(), datetime.min.time())
    already = db.query(models.VideoView).filter(
        models.VideoView.user_id == current_user.id,
        models.VideoView.video_id == video_id,
        models.VideoView.created_at >= today_start
    ).first()
    if not already:
        db.add(models.VideoView(user_id=current_user.id, video_id=video_id))
        owner = db.query(models.User).filter(models.User.id == video.owner_id).first()
        if owner:
            owner.total_views = (getattr(owner, "total_views", 0) or 0) + 1
    db.commit()
    return {"view_count": video.view_count, "views": video.view_count}

@router.get("/{video_id}", response_model=schemas.VideoOut)
def get_video(video_id: int, db: Session = Depends(get_db)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    return enrich_video(video, db, None)

@router.put("/{video_id}", response_model=schemas.VideoOut)
def update_video(video_id: int, video_update: schemas.VideoUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    for key, value in video_update.dict(exclude_unset=True).items():
        setattr(video, key, value)
    db.commit()
    db.refresh(video)
    return enrich_video(video, db, current_user)

@router.delete("/{video_id}")
def delete_video(video_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.owner_id != current_user.id and current_user.username != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    db.delete(video)
    db.commit()
    return {"detail": "Video deleted"}
