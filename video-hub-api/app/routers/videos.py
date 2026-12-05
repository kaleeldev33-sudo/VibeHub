# from fastapi import APIRouter, Depends, HTTPException, Form, File, UploadFile
# from sqlalchemy.orm import Session
# from typing import List
# import shutil
# import uuid
# import os

# from app.database import get_db
# # FIXED: Direct import, no circular
# from app.models import User, Video, Like, Comment
# from app import schemas
# from app.dependencies.auth import get_current_user

# router = APIRouter(prefix="/videos", tags=["Videos"])

# @router.post("/upload", response_model=schemas.VideoOut)
# async def upload_video(
#     title: str = Form(...),
#     description: str = Form(""),
#     category: schemas.CategoryEnum = Form(...),
#     sound_name: str = Form("Original sound"),
#     sound_url: str = Form(""),
#     file: UploadFile = File(...),
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     if not file.content_type or not file.content_type.startswith("video/"):
#         raise HTTPException(status_code=400, detail="File must be a video")
    
#     upload_dir = "uploads"
#     os.makedirs(upload_dir, exist_ok=True)
    
#     ext = file.filename.split(".")[-1] if "." in file.filename else "mp4"
#     unique_name = f"{uuid.uuid4().hex}.{ext}"
#     file_path = os.path.join(upload_dir, unique_name)
    
#     with open(file_path, "wb") as buffer:
#         shutil.copyfileobj(file.file, buffer)
    
#     file_path_unix = file_path.replace("\\", "/")
#     full_url = f"http://127.0.0.1:8000/{file_path_unix}"
        
#     db_video = Video(
#         title=title,
#         description=description,
#         category=category,
#         video_url=full_url,
#         sound_name=sound_name,
#         sound_url=sound_url,
#         owner_id=current_user.id,
#         view_count=0,
#         like_count=0,
#         comment_count=0,
#         is_promoted=0
#     )
#     db.add(db_video)
#     db.commit()
#     db.refresh(db_video)
#     db_video.owner_username = current_user.username
#     return db_video

# @router.get("", response_model=List[schemas.VideoOut])
# @router.get("/", response_model=List[schemas.VideoOut])
# def get_all_videos(db: Session = Depends(get_db)):
#     videos = db.query(Video).order_by(Video.is_promoted.desc(), Video.created_at.desc()).all()
#     for v in videos:
#         owner = db.query(User).filter(User.id == v.owner_id).first()
#         v.owner_username = owner.username if owner else "Unknown"
#     return videos

# @router.get("/feed", response_model=List[schemas.VideoOut])
# def get_feed(db: Session = Depends(get_db)):
#     videos = db.query(Video).order_by(Video.is_promoted.desc(), Video.created_at.desc()).all()
#     for v in videos:
#         owner = db.query(User).filter(User.id == v.owner_id).first()
#         v.owner_username = owner.username if owner else "Unknown"
#     return videos

# @router.get("/user/{username}", response_model=List[schemas.VideoOut])
# def get_videos_by_username(username: str, db: Session = Depends(get_db)):
#     user = db.query(User).filter(User.username == username).first()
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
#     videos = db.query(Video).filter(Video.owner_id == user.id).order_by(Video.created_at.desc()).all()
#     for v in videos:
#         v.owner_username = user.username
#     return videos

# @router.post("/{video_id}/like")
# @router.post("/{video_id}/likes")
# def like_video(video_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     existing = db.query(Like).filter(Like.user_id==current_user.id, Like.video_id==video_id).first()
#     if existing:
#         db.delete(existing)
#         video.like_count = max(0, (video.like_count or 1) - 1)
#         liked = False
#     else:
#         db.add(Like(user_id=current_user.id, video_id=video_id))
#         video.like_count = (video.like_count or 0) + 1
#         liked = True
#     db.commit()
#     db.refresh(video)
#     return {"likes": video.like_count, "like_count": video.like_count, "liked": liked}
# @router.get("/{video_id}/likes")
# def get_likes(video_id: int, db: Session = Depends(get_db)):
#     count = db.query(Like).filter(Like.video_id==video_id).count()
#     return {"like_count": count, "likes": count}

# @router.get("/{video_id}/comments")
# def get_comments(video_id: int, db: Session = Depends(get_db)):
#     comments = db.query(Comment).filter(Comment.video_id==video_id).order_by(Comment.created_at.asc()).all()
#     result = []
#     for c in comments:
#         user = db.query(User).filter(User.id==c.user_id).first()
#         result.append({"id": c.id, "text": c.text, "username": user.username if user else "Unknown", "user_id": c.user_id, "created_at": c.created_at})
#     return result

# @router.post("/{video_id}/comment")
# @router.post("/{video_id}/comments")
# def add_comment(video_id: int, comment: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     text = comment.get("text") or comment.get("content") or ""
#     if not text.strip():
#         raise HTTPException(status_code=400, detail="Comment cannot be empty")
#     new = Comment(text=text.strip(), user_id=current_user.id, video_id=video_id)
#     db.add(new)
#     video.comment_count = (video.comment_count or 0) + 1
#     db.commit()
#     db.refresh(new)
#     return {"status":"ok", "id": new.id, "text": new.text, "username": current_user.username}

# @router.post("/{video_id}/view")
# def add_view(video_id: int, db: Session = Depends(get_db)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         return {"view_count": 0}
#     video.view_count = (video.view_count or 0) + 1
#     db.commit()
#     return {"view_count": video.view_count, "views": video.view_count}

# @router.get("/{video_id}", response_model=schemas.VideoOut)
# def get_video(video_id: int, db: Session = Depends(get_db)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     owner = db.query(User).filter(User.id == video.owner_id).first()
#     video.owner_username = owner.username if owner else "Unknown"
#     return video

# @router.delete("/{video_id}")
# def delete_video(video_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     if video.owner_id != current_user.id and current_user.username not in ["admin", "kaleel_dev", "kaleel"]:
#         raise HTTPException(status_code=403, detail="Not authorized")
#     db.delete(video)
#     db.commit()
#     return {"detail": "Video deleted"}


# # FIXED PROMOTE - no models reference
# @router.post("/{video_id}/promote")
# def promote_video(video_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     if video.owner_id != current_user.id:
#         raise HTTPException(status_code=403, detail="Not your video")
    
#     video.is_promoted = 1
#     db.commit()
#     db.refresh(video)
#     return {"status": "promoted", "video_id": video_id}



# @router.post("/remove-watermark")
# def remove_watermark(file: UploadFile = File(...)):
#     upload_dir = "uploads/cleaned"
#     os.makedirs(upload_dir, exist_ok=True)
#     unique_name = f"{uuid.uuid4().hex}.mp4"
#     file_path = os.path.join(upload_dir, unique_name)
#     with open(file_path, "wb") as buffer:
#         shutil.copyfileobj(file.file, buffer)
#     return {"cleaned_url": f"http://127.0.0.1:8000/{file_path}", "watermark": "VibeHub"}



# from fastapi import APIRouter, Depends, HTTPException, Form, File, UploadFile
# from sqlalchemy.orm import Session
# from typing import List
# import shutil
# import uuid
# import os

# from app import models, schemas
# from app.database import get_db
# from app.dependencies.auth import get_current_user

# router = APIRouter(prefix="/videos", tags=["Videos"])

# @router.post("/upload", response_model=schemas.VideoOut)
# async def upload_video(
#     title: str = Form(...),
#     description: str = Form(""),
#     category: schemas.CategoryEnum = Form(...),
#     sound_name: str = Form("Original sound"),
#     sound_url: str = Form(""),
#     file: UploadFile = File(...),
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     if not file.content_type or not file.content_type.startswith("video/"):
#         raise HTTPException(status_code=400, detail="File must be a video")
    
#     upload_dir = "uploads"
#     os.makedirs(upload_dir, exist_ok=True)
    
#     ext = file.filename.split(".")[-1] if "." in file.filename else "mp4"
#     unique_name = f"{uuid.uuid4().hex}.{ext}"
#     file_path = os.path.join(upload_dir, unique_name)
    
#     with open(file_path, "wb") as buffer:
#         shutil.copyfileobj(file.file, buffer)
    
#     file_path_unix = file_path.replace("\\", "/")
#     full_url = f"http://127.0.0.1:8000/{file_path_unix}"
        
#     db_video = models.Video(
#         title=title,
#         description=description,
#         category=category,
#         video_url=full_url,
#         sound_name=sound_name,
#         sound_url=sound_url,
#         owner_id=current_user.id,
#         view_count=0,
#         like_count=0,
#         comment_count=0,
#         is_promoted=0
#     )
#     db.add(db_video)
#     db.commit()
#     db.refresh(db_video)
    
#     # VH LOCKED - return with owner info
#     db_video.owner_username = current_user.username
#     return db_video

# @router.get("", response_model=List[schemas.VideoOut])
# @router.get("/", response_model=List[schemas.VideoOut])
# def get_all_videos(db: Session = Depends(get_db)):
#     videos = db.query(models.Video).order_by(models.Video.is_promoted.desc(), models.Video.created_at.desc()).all()
#     result = []
#     for v in videos:
#         owner = db.query(models.User).filter(models.User.id == v.owner_id).first()
#         v.owner_username = owner.username if owner else "Unknown"
#         result.append(v)
#     return result

# @router.get("/feed", response_model=List[schemas.VideoOut])
# def get_feed(db: Session = Depends(get_db)):
#     videos = db.query(models.Video).order_by(models.Video.is_promoted.desc(), models.Video.created_at.desc()).all()
#     result = []
#     for v in videos:
#         owner = db.query(models.User).filter(models.User.id == v.owner_id).first()
#         v.owner_username = owner.username if owner else "Unknown"
#         result.append(v)
#     return result

# @router.get("/user/{username}", response_model=List[schemas.VideoOut])
# def get_videos_by_username(username: str, db: Session = Depends(get_db)):
#     user = db.query(models.User).filter(models.User.username == username).first()
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
    
#     videos = db.query(models.Video).filter(models.Video.owner_id == user.id).order_by(models.Video.created_at.desc()).all()
#     for v in videos:
#         v.owner_username = user.username
#     return videos

# # ===== LIKES - DB CONNECTED + VH LOCKED =====
# @router.post("/{video_id}/like")
# @router.post("/{video_id}/likes")
# def like_video(video_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     video = db.query(models.Video).filter(models.Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
    
#     existing = db.query(models.Like).filter(models.Like.user_id==current_user.id, models.Like.video_id==video_id).first()
#     if existing:
#                     db.delete(existing)
#                     video.like_count = max(0, (video.like_count or 1) - 1)
#                     liked = False
#     else:
#                     db.add(models.Like(user_id=current_user.id, video_id=video_id))
#                     video.like_count = (video.like_count or 0) + 1
#                     liked = True
#     db.commit()
#     db.refresh(video)
#     return {"likes": video.like_count, "like_count": video.like_count, "liked": liked}

# @router.get("/{video_id}/likes")
# def get_likes(video_id: int, db: Session = Depends(get_db)):
#     count = db.query(models.Like).filter(models.Like.video_id==video_id).count()
#     return {"like_count": count, "likes": count}

# # ===== COMMENTS - DB CONNECTED + VH LOCKED =====
# @router.get("/{video_id}/comments")
# def get_comments(video_id: int, db: Session = Depends(get_db)):
#     comments = db.query(models.Comment).filter(models.Comment.video_id==video_id).order_by(models.Comment.created_at.asc()).all()
#     result = []
#     for c in comments:
#         user = db.query(models.User).filter(models.User.id==c.user_id).first()
#         result.append({
#             "id": c.id,
#             "text": c.text,
#             "username": user.username if user else "Unknown",
#             "user_id": c.user_id,
#             "created_at": c.created_at
#         })
#     return result

# @router.post("/{video_id}/comment")
# @router.post("/{video_id}/comments")
# def add_comment(video_id: int, comment: dict, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     video = db.query(models.Video).filter(models.Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
    
#     text = comment.get("text") or comment.get("content") or ""
#     if not text.strip():
#         raise HTTPException(status_code=400, detail="Comment cannot be empty")
    
#     new = models.Comment(text=text.strip(), user_id=current_user.id, video_id=video_id)
#     db.add(new)
#     video.comment_count = (video.comment_count or 0) + 1
#     db.commit()
#     db.refresh(new)
    
#     return {"status":"ok", "id": new.id, "text": new.text, "username": current_user.username}

# # ===== VIEWS - DB CONNECTED =====
# @router.post("/{video_id}/view")
# def add_view(video_id: int, db: Session = Depends(get_db)):
    
#     video = db.query(models.Video).filter(models.Video.id == video_id).first()
    
#     if not video:
#         return {"view_count": 0}
   
#     video.view_count = (video.view_count or 0) + 1
#     db.commit()
#     return {"view_count": video.view_count, "views": video.view_count}

# @router.get("/{video_id}", response_model=schemas.VideoOut)
# def get_video(video_id: int, db: Session = Depends(get_db)):
#     video = db.query(models.Video).filter(models.Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     owner = db.query(models.User).filter(models.User.id == video.owner_id).first()
#     video.owner_username = owner.username if owner else "Unknown"
#     return video

# @router.put("/{video_id}", response_model=schemas.VideoOut)
# def update_video(
#     video_id: int,
#     video_update: schemas.VideoUpdate,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     video = db.query(models.Video).filter(models.Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     if video.owner_id != current_user.id:
#         raise HTTPException(status_code=403, detail="Not authorized")
    
#     for key, value in video_update.dict(exclude_unset=True).items():
#         setattr(video, key, value)
    
#     db.commit()
#     db.refresh(video)
#     owner = db.query(models.User).filter(models.User.id == video.owner_id).first()
#     video.owner_username = owner.username if owner else "Unknown"
#     return video

# @router.delete("/{video_id}")
# def delete_video(
#     video_id: int,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     video = db.query(models.Video).filter(models.Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     # Allow admin or owner
#     if video.owner_id != current_user.id and current_user.username != "admin":
#         raise HTTPException(status_code=403, detail="Not authorized")
    
#     try:
#         if "uploads" in video.video_url:
#             local_path = video.video_url.split("8000/")[-1].lstrip("/")
#             if os.path.exists(local_path):
#                 os.remove(local_path)
#     except:
#         pass
    
#     db.delete(video)
#     db.commit()
#     return {"detail": "Video deleted"}




from fastapi import APIRouter, Depends, HTTPException, Form, File, UploadFile
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, date
import shutil
import uuid
import os

from app import models, schemas
from app.database import get_db
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/videos", tags=["Videos"])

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
    
    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "mp4"
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    file_path = os.path.join(upload_dir, unique_name)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    file_path_unix = file_path.replace("\\", "/")
    full_url = f"http://127.0.0.1:8000/{file_path_unix}"
        
    db_video = models.Video(
        title=title,
        description=description,
        category=category,
        video_url=full_url,
        sound_name=sound_name,
        sound_url=sound_url,
        owner_id=current_user.id,
        view_count=0,
        like_count=0,
        comment_count=0,
        is_promoted=0
    )
    db.add(db_video)
    db.commit()
    db.refresh(db_video)
    
    # VH LOCKED - return with owner info
    db_video.owner_username = current_user.username
    return db_video

@router.get("", response_model=List[schemas.VideoOut])
@router.get("/", response_model=List[schemas.VideoOut])
def get_all_videos(db: Session = Depends(get_db)):
    videos = db.query(models.Video).order_by(models.Video.is_promoted.desc(), models.Video.created_at.desc()).all()
    result = []
    for v in videos:
        owner = db.query(models.User).filter(models.User.id == v.owner_id).first()
        v.owner_username = owner.username if owner else "Unknown"
        result.append(v)
    return result

@router.get("/feed", response_model=List[schemas.VideoOut])
def get_feed(db: Session = Depends(get_db)):
    videos = db.query(models.Video).order_by(models.Video.is_promoted.desc(), models.Video.created_at.desc()).all()
    result = []
    for v in videos:
        owner = db.query(models.User).filter(models.User.id == v.owner_id).first()
        v.owner_username = owner.username if owner else "Unknown"
        result.append(v)
    return result

@router.get("/user/{username}", response_model=List[schemas.VideoOut])
def get_videos_by_username(username: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    videos = db.query(models.Video).filter(models.Video.owner_id == user.id).order_by(models.Video.created_at.desc()).all()
    for v in videos:
        v.owner_username = user.username
    return videos

# ===== LIKES - DB CONNECTED + VH LOCKED =====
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

# ===== COMMENTS - DB CONNECTED + VH LOCKED =====
@router.get("/{video_id}/comments")
def get_comments(video_id: int, db: Session = Depends(get_db)):
    comments = db.query(models.Comment).filter(models.Comment.video_id==video_id).order_by(models.Comment.created_at.asc()).all()
    result = []
    for c in comments:
        user = db.query(models.User).filter(models.User.id==c.user_id).first()
        result.append({
            "id": c.id,
            "text": c.text,
            "username": user.username if user else "Unknown",
            "user_id": c.user_id,
            "created_at": c.created_at
        })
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

# ===== VIEWS - DB CONNECTED + WALLET TASK CONNECTED =====
@router.post("/{video_id}/view")
def add_view(video_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        return {"view_count": 0}
    video.view_count = (video.view_count or 0) + 1

    # --- CONNECTED TO WALLET: Save who watched, for Watch 5 task ---
    # Only count 1 view per user per video per day, so person no fit spam same video 5 times
    today_start = datetime.combine(date.today(), datetime.min.time())
    already = db.query(models.VideoView).filter(
        models.VideoView.user_id == current_user.id,
        models.VideoView.video_id == video_id,
        models.VideoView.created_at >= today_start
    ).first()
    if not already:
        db.add(models.VideoView(user_id=current_user.id, video_id=video_id))
        # Also update owner total_views for leaderboard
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
    owner = db.query(models.User).filter(models.User.id == video.owner_id).first()
    video.owner_username = owner.username if owner else "Unknown"
    return video

@router.put("/{video_id}", response_model=schemas.VideoOut)
def update_video(
    video_id: int,
    video_update: schemas.VideoUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    for key, value in video_update.dict(exclude_unset=True).items():
        setattr(video, key, value)
    
    db.commit()
    db.refresh(video)
    owner = db.query(models.User).filter(models.User.id == video.owner_id).first()
    video.owner_username = owner.username if owner else "Unknown"
    return video

@router.delete("/{video_id}")
def delete_video(
    video_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    video = db.query(models.Video).filter(models.Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    # Allow admin or owner
    if video.owner_id != current_user.id and current_user.username != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        if "uploads" in video.video_url:
            local_path = video.video_url.split("8000/")[-1].lstrip("/")
            if os.path.exists(local_path):
                os.remove(local_path)
    except:
        pass
    
    db.delete(video)
    db.commit()
    return {"detail": "Video deleted"}