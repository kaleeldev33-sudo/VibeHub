from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
from sqlalchemy.orm import Session

from .database import Base, engine
from . import models

Base.metadata.create_all(bind=engine)

from .routers import auth, videos, users
from app.routers.Admin import router as admin_router

try:
    from .routers import promote
    promote_router = promote.router
except:
    try:
        from .routers import promotion
        promote_router = promotion.router
    except:
        promote_router = None

from app.database import get_db
from app.dependencies.auth import get_current_user

app = FastAPI(title="VibeHub API")

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(auth.router)
app.include_router(videos.router)
app.include_router(users.router)
if promote_router:
    app.include_router(promote_router)
app.include_router(admin_router)

from app.routers import wallet
app.include_router(wallet.router)

from app.routers import message
app.include_router(message.router)

@app.get("/")
def root():
    return {"message": "VibeHub API dey run"}

@app.get("/make-me-admin/{username}")
def make_me_admin(username: str, db: Session = Depends(get_db)):
    u = db.query(models.User).filter(models.User.username == username).first()
    if not u:
        return {"error": f"user {username} not found"}
    u.is_admin = True
    u.is_pro = True
    db.commit()
    return {"ok": True, "message": f"{username} now Admin + Pro"}

# =====================================================
# PROFILE - LIKED / SAVED / UPDATE
# =====================================================
def _video_to_dict(v, db: Session):
    owner = db.query(models.User).filter(models.User.id == v.owner_id).first()
    return {
        "id": v.id,
        "title": getattr(v, "title", None) or getattr(v, "caption", None) or "",
        "caption": getattr(v, "caption", None) or getattr(v, "title", None) or "",
        "description": getattr(v, "description", None) or "",
        "video_url": getattr(v, "video_url", None) or getattr(v, "url", None) or "",
        "thumbnail": getattr(v, "thumbnail", None) or getattr(v, "cover", None) or "",
        "like_count": getattr(v, "like_count", 0) or 0,
        "view_count": getattr(v, "view_count", 0) or 0,
        "is_promoted": getattr(v, "is_promoted", 0) or 0,
        "owner_username": owner.username if owner else "Unknown",
        "owner": {"username": owner.username if owner else "Unknown"},
        "username": owner.username if owner else "Unknown",
    }

@app.get("/users/{username}/liked")
def get_liked(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    if not hasattr(models, "Like"):
        return []
    try:
        target = db.query(models.User).filter(models.User.username == username).first()
        if not target:
            return []
        likes = db.query(models.Like).filter(models.Like.user_id == target.id).all()
        video_ids = [l.video_id for l in likes if getattr(l, "video_id", None)]
        if not video_ids:
            return []
        vids = db.query(models.Video).filter(models.Video.id.in_(video_ids)).all()
        return [_video_to_dict(v, db) for v in vids]
    except Exception as e:
        print("liked error:", e)
        return []

@app.get("/users/{username}/saved")
def get_saved(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    SavedModel = getattr(models, "Saved", None) or getattr(models, "Save", None) or getattr(models, "Bookmark", None)
    if not SavedModel:
        return []
    try:
        target = db.query(models.User).filter(models.User.username == username).first()
        if not target:
            return []
        if hasattr(SavedModel, "user_id"):
            saved = db.query(SavedModel).filter(SavedModel.user_id == target.id).all()
        else:
            saved = db.query(SavedModel).filter(SavedModel.username == username).all()
        video_ids = [getattr(s, "video_id", None) for s in saved if getattr(s, "video_id", None)]
        if not video_ids:
            return []
        vids = db.query(models.Video).filter(models.Video.id.in_(video_ids)).all()
        return [_video_to_dict(v, db) for v in vids]
    except Exception as e:
        print("saved error:", e)
        return []

@app.put("/users/me")
def update_me(data: dict, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    u = db.query(models.User).filter(models.User.id == current_user.id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if data.get("username"):
        u.username = data["username"]
    if "bio" in data and hasattr(u, "bio"):
        u.bio = data["bio"]
    db.commit()
    db.refresh(u)
    return {"ok": True, "username": u.username, "bio": getattr(u, "bio", ""), "id": u.id}






# from fastapi import FastAPI, Depends
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.staticfiles import StaticFiles
# import os
# from sqlalchemy.orm import Session

# from .database import Base, engine
# from . import models

# Base.metadata.create_all(bind=engine)

# from .routers import auth, videos, users
# from app.routers.Admin import router as admin_router

# try:
#     from .routers import promote
#     promote_router = promote.router
# except:
#     try:
#         from .routers import promotion
#         promote_router = promotion.router
#     except:
#         promote_router = None

# from app.database import get_db

# app = FastAPI(title="VibeHub API")

# app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
# os.makedirs("uploads", exist_ok=True)
# app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# app.include_router(auth.router)
# app.include_router(videos.router)
# app.include_router(users.router)
# if promote_router:
#     app.include_router(promote_router)
# app.include_router(admin_router)


# from app.routers import wallet
# app.include_router(wallet.router)


# @app.get("/")
# def root():
#     return {"message": "VibeHub API dey run"}

# @app.get("/make-me-admin/{username}")
# def make_me_admin(username: str, db: Session = Depends(get_db)):
#     u = db.query(models.User).filter(models.User.username == username).first()
#     if not u:
#         return {"error": f"user {username} not found"}
#     u.is_admin = True
#     u.is_pro = True
#     db.commit()
#     return {"ok": True, "message": f"{username} now Admin + Pro"}


