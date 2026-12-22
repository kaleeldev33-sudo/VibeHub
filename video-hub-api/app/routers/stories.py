from fastapi import APIRouter, Depends, HTTPException, Form, File, UploadFile
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import os
import cloudinary
import cloudinary.uploader
from app.database import get_db
from app.models import User, Story
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/stories", tags=["Stories"])

cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True
)

@router.post("/upload")
async def upload_story(caption: str = Form(""), file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not os.getenv("CLOUDINARY_CLOUD_NAME"):
        raise HTTPException(status_code=500, detail="Cloudinary not configured")
    is_video = (file.content_type or "").startswith("video/")
    try:
        result = cloudinary.uploader.upload(
            file.file,
            resource_type="video" if is_video else "image",
            folder="vibehub/stories"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cloudinary upload failed: {str(e)}")
    url = result.get("secure_url")
    story = Story(user_id=current_user.id, username=current_user.username, media_url=url, media_type="video" if is_video else "image", caption=caption, expires_at=datetime.utcnow() + timedelta(hours=24))
    db.add(story); db.commit(); db.refresh(story)
    return {"ok": True, "story": story}

@router.get("/feed")
def get_feed(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    stories = db.query(Story).filter(Story.expires_at > datetime.utcnow()).order_by(Story.created_at.desc()).all()
    grouped = {}
    for s in stories:
        if s.username not in grouped:
            grouped[s.username] = {"username": s.username, "user_id": s.user_id, "stories": [], "latest": s.created_at}
        grouped[s.username]["stories"].append({"id": s.id, "media_url": s.media_url, "media_type": s.media_type, "caption": s.caption, "created_at": s.created_at})
    result = list(grouped.values())
    result.sort(key=lambda x: 0 if x["username"] == current_user.username else 1)
    return result

@router.get("/{story_id}")
def view_story(story_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    s = db.query(Story).filter(Story.id == story_id).first()
    if not s: raise HTTPException(404, "Story not found")
    s.views_count = (s.views_count or 0) + 1; db.commit()
    return s

@router.delete("/{story_id}")
def delete_story(story_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    s = db.query(Story).filter(Story.id == story_id).first()
    if not s: raise HTTPException(404, "Not found")
    if s.user_id != current_user.id: raise HTTPException(403, "Not yours")
    db.delete(s); db.commit()
    return {"ok": True}