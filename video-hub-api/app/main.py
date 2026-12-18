from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os, uuid, shutil
from sqlalchemy.orm import Session
from sqlalchemy import func

from .database import Base, engine
from . import models

from .routers import auth, videos, users
from datetime import datetime, timedelta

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

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "https://vibe-hub-sigma.vercel.app",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
os.makedirs("uploads", exist_ok=True)
os.makedirs("uploads/avatars", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# =====================================================
# HELPERS - MUST BE BEFORE ROUTES
# =====================================================
BASE_URL = os.getenv("BASE_URL", os.getenv("RENDER_EXTERNAL_URL", ""))

def get_base_url(request: Request = None):
    if request:
        base = str(request.base_url).rstrip("/")
        return base
    if BASE_URL:
        return BASE_URL.rstrip("/")
    return "http://127.0.0.1:8000"

def full_avatar(url, request: Request = None):
    if not url:
        return ""
    if url.startswith("http") or url.startswith("data:") or url.startswith("blob:"):
        if "127.0.0.1" in url or "localhost" in url:
            try:
                path_part = url.split("8000", 1)[-1] if "8000" in url else url
                if "localhost" in url:
                    idx = url.find("/uploads/")
                    if idx != -1:
                        path_part = url[idx:]
                base = get_base_url(request)
                return f"{base}{path_part if path_part.startswith('/') else '/' + path_part}"
            except:
                return url
        return url
    base = get_base_url(request)
    return f"{base}{url if url.startswith('/') else '/' + url}"

def _video_to_dict(v, db: Session, request: Request = None):
    owner = db.query(models.User).filter(models.User.id == v.owner_id).first()
    avatar = ""
    if owner:
        raw = getattr(owner, "avatar_url", "") or getattr(owner, "profile_pic", "") or ""
        avatar = full_avatar(raw, request)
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
        "owner": {"username": owner.username if owner else "Unknown", "avatar_url": avatar, "profile_pic": avatar},
        "username": owner.username if owner else "Unknown",
        "avatar_url": avatar,
        "owner_avatar_url": avatar,
        "profile_pic": avatar,
    }

def _user_to_dict(u, db: Session, current_user=None, request: Request = None):
    is_following = False
    if current_user and hasattr(models, "Follow") and u.id != getattr(current_user, "id", None):
        try:
            f = db.query(models.Follow).filter(models.Follow.follower_id == current_user.id, models.Follow.following_id == u.id).first()
            is_following = bool(f)
        except:
            is_following = False
    try:
        followers_live = db.query(models.Follow).filter(models.Follow.following_id == u.id).count()
    except:
        followers_live = getattr(u, "followers_count", 0) or 0
    try:
        following_live = db.query(models.Follow).filter(models.Follow.follower_id == u.id).count()
    except:
        following_live = getattr(u, "following_count", 0) or 0
    try:
        total_likes_live = db.query(func.coalesce(func.sum(models.Video.like_count), 0)).filter(models.Video.owner_id == u.id).scalar() or 0
    except:
        total_likes_live = getattr(u, "total_likes", 0) or 0
    raw = getattr(u, "avatar_url", "") or getattr(u, "profile_pic", "") or ""
    avatar = full_avatar(raw, request)
    return {
        "id": u.id,
        "username": u.username,
        "email": getattr(u, "email", "") or "",
        "bio": getattr(u, "bio", "") or "",
        "avatar_url": avatar,
        "profile_pic": avatar,
        "is_verified": getattr(u, "is_verified", True),
        "is_following": is_following,
        "followers_count": int(followers_live),
        "following_count": int(following_live),
        "total_likes": int(total_likes_live),
    }

def _live_followers(db: Session, user_id: int):
    try:
        return db.query(models.Follow).filter(models.Follow.following_id == user_id).count()
    except:
        return 0

def _live_following(db: Session, user_id: int):
    try:
        return db.query(models.Follow).filter(models.Follow.follower_id == user_id).count()
    except:
        return 0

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

@app.get("/users/me")
def get_me(request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    u = db.query(models.User).filter(models.User.id == current_user.id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    return _user_to_dict(u, db, current_user, request)

@app.get("/users/{username}")
def get_user_by_username(username: str, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    if username == "me":
        u = db.query(models.User).filter(models.User.id == current_user.id).first()
        return _user_to_dict(u, db, current_user, request)
    u = db.query(models.User).filter(models.User.username == username).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    return _user_to_dict(u, db, current_user, request)

@app.get("/users/{username}/liked")
def get_liked(username: str, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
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
        return [_video_to_dict(v, db, request) for v in vids]
    except Exception as e:
        print("liked error:", e)
        return []

@app.get("/users/{username}/saved")
def get_saved(username: str, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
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
        return [_video_to_dict(v, db, request) for v in vids]
    except Exception as e:
        print("saved error:", e)
        return []

def upload_to_cloudinary(file_bytes, filename):
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME")
    api_key = os.getenv("CLOUDINARY_API_KEY")
    api_secret = os.getenv("CLOUDINARY_API_SECRET")
    if not cloud_name or not api_key or not api_secret:
        return None
    try:
        import cloudinary
        import cloudinary.uploader
        cloudinary.config(cloud_name=cloud_name, api_key=api_key, api_secret=api_secret, secure=True)
        res = cloudinary.uploader.upload(file_bytes, public_id=f"vibehub/avatars/{filename}", overwrite=True, resource_type="image")
        return res.get("secure_url")
    except Exception as e:
        print("cloudinary avatar fail:", e)
        return None

@app.post("/users/me/avatar")
def upload_avatar(request: Request, file: UploadFile = File(...), db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    u = db.query(models.User).filter(models.User.id == current_user.id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    contents = file.file.read()
    ext = "jpg"
    if "." in (file.filename or ""):
        ext = file.filename.split(".")[-1].lower()[:5]
    filename_base = f"{u.id}_{uuid.uuid4().hex[:8]}"
    cloud_url = upload_to_cloudinary(contents, filename_base)
    if cloud_url:
        url = cloud_url
        old = getattr(u, "avatar_url", "") or ""
        if old and old.startswith("/uploads/avatars/"):
            try:
                old_path = old.lstrip("/")
                if os.path.exists(old_path):
                    os.remove(old_path)
            except:
                pass
    else:
        old = getattr(u, "avatar_url", "") or ""
        if old and old.startswith("/uploads/avatars/"):
            try:
                old_path = old.lstrip("/")
                if os.path.exists(old_path):
                    os.remove(old_path)
            except:
                pass
        filename = f"{filename_base}.{ext}"
        path = os.path.join("uploads/avatars", filename)
        with open(path, "wb") as f:
            f.write(contents)
        rel_url = f"/uploads/avatars/{filename}"
        url = full_avatar(rel_url, request)
        if hasattr(u, "avatar_url"):
            u.avatar_url = rel_url
        if hasattr(u, "profile_pic"):
            u.profile_pic = rel_url
        db.commit()
        db.refresh(u)
        return {"ok": True, "avatar_url": url, "profile_pic": url}
    if hasattr(u, "avatar_url"):
        u.avatar_url = url
    if hasattr(u, "profile_pic"):
        u.profile_pic = url
    db.commit()
    db.refresh(u)
    return {"ok": True, "avatar_url": url, "profile_pic": url}

@app.put("/users/me")
def update_me(data: dict, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    u = db.query(models.User).filter(models.User.id == current_user.id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if data.get("username"):
        u.username = data["username"]
    if "bio" in data and hasattr(u, "bio"):
        u.bio = data["bio"]
    if data.get("avatar_url") and hasattr(u, "avatar_url"):
        u.avatar_url = data["avatar_url"]
    if data.get("profile_pic") and hasattr(u, "profile_pic"):
        u.profile_pic = data["profile_pic"]
    db.commit()
    db.refresh(u)
    return {"ok": True, "username": u.username, "bio": getattr(u, "bio", ""), "avatar_url": full_avatar(getattr(u, "avatar_url", ""), request), "profile_pic": full_avatar(getattr(u, "profile_pic", ""), request), "id": u.id}

@app.patch("/users/me")
def update_me_patch(data: dict, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return update_me(data, request, db, current_user)

@app.post("/users/{username}/follow")
def follow_user(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    target = db.query(models.User).filter(models.User.username == username).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == current_user.id:
        return {"ok": True, "is_following": False, "followers_count": _live_followers(db, target.id), "following_count": _live_following(db, target.id), "message": "Cannot follow yourself"}
    if not hasattr(models, "Follow"):
        raise HTTPException(status_code=500, detail="Follow model not added yet")
    existing = db.query(models.Follow).filter(models.Follow.follower_id == current_user.id, models.Follow.following_id == target.id).first()
    if existing:
        return {"ok": True, "is_following": True, "followers_count": _live_followers(db, target.id), "following_count": _live_following(db, current_user.id)}
    db.add(models.Follow(follower_id=current_user.id, following_id=target.id))
    if hasattr(target, "followers_count"):
        target.followers_count = (target.followers_count or 0) + 1
    me = db.query(models.User).filter(models.User.id == current_user.id).first()
    if me and hasattr(me, "following_count"):
        me.following_count = (me.following_count or 0) + 1
    db.commit()
    return {"ok": True, "is_following": True, "followers_count": _live_followers(db, target.id), "following_count": _live_following(db, current_user.id)}

@app.delete("/users/{username}/follow")
def unfollow_user(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    target = db.query(models.User).filter(models.User.username == username).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if not hasattr(models, "Follow"):
        return {"ok": True, "is_following": False, "followers_count": _live_followers(db, target.id)}
    existing = db.query(models.Follow).filter(models.Follow.follower_id == current_user.id, models.Follow.following_id == target.id).first()
    if existing:
        db.delete(existing)
        if hasattr(target, "followers_count"):
            target.followers_count = max(0, (target.followers_count or 0) - 1)
        me = db.query(models.User).filter(models.User.id == current_user.id).first()
        if me and hasattr(me, "following_count"):
            me.following_count = max(0, (me.following_count or 0) - 1)
        db.commit()
    return {"ok": True, "is_following": False, "followers_count": _live_followers(db, target.id), "following_count": _live_following(db, current_user.id)}

@app.post("/users/{username}/unfollow")
def unfollow_alias(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return unfollow_user(username, db, current_user)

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

from app.routers import stories
app.include_router(stories.router)

from app.routers import leaderboard
app.include_router(leaderboard.router)


# from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.staticfiles import StaticFiles
# import os, uuid, shutil
# from sqlalchemy.orm import Session
# from sqlalchemy import func

# from .database import Base, engine
# from . import models


# from .routers import auth, videos, users
# from datetime import datetime, timedelta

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
# from app.dependencies.auth import get_current_user

# app = FastAPI(title="VibeHub API")

# # app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[
#     "http://localhost:5173",
#     "http://127.0.0.1:5173",
#     "http://localhost:5174",
#     "http://127.0.0.1:5174",
#     "https://vibe-hub-sigma.vercel.app",
# ],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )
# os.makedirs("uploads", exist_ok=True)
# os.makedirs("uploads/avatars", exist_ok=True)
# app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# # =====================================================
# # HELPERS - MUST BE BEFORE ROUTES
# # =====================================================
# BASE_URL = "http://127.0.0.1:8000"
# def full_avatar(url):
#     if not url:
#         return ""
#     if url.startswith("http") or url.startswith("data:") or url.startswith("blob:"):
#         return url
#     return f"{BASE_URL}{url if url.startswith('/') else '/' + url}"

# def _video_to_dict(v, db: Session):
#     owner = db.query(models.User).filter(models.User.id == v.owner_id).first()
#     avatar = ""
#     if owner:
#         raw = getattr(owner, "avatar_url", "") or getattr(owner, "profile_pic", "") or ""
#         avatar = full_avatar(raw)
#     return {
#         "id": v.id,
#         "title": getattr(v, "title", None) or getattr(v, "caption", None) or "",
#         "caption": getattr(v, "caption", None) or getattr(v, "title", None) or "",
#         "description": getattr(v, "description", None) or "",
#         "video_url": getattr(v, "video_url", None) or getattr(v, "url", None) or "",
#         "thumbnail": getattr(v, "thumbnail", None) or getattr(v, "cover", None) or "",
#         "like_count": getattr(v, "like_count", 0) or 0,
#         "view_count": getattr(v, "view_count", 0) or 0,
#         "is_promoted": getattr(v, "is_promoted", 0) or 0,
#         "owner_username": owner.username if owner else "Unknown",
#         "owner": {"username": owner.username if owner else "Unknown", "avatar_url": avatar, "profile_pic": avatar},
#         "username": owner.username if owner else "Unknown",
#         "avatar_url": avatar,
#         "owner_avatar_url": avatar,
#         "profile_pic": avatar,
#     }

# def _user_to_dict(u, db: Session, current_user=None):
#     is_following = False
#     if current_user and hasattr(models, "Follow") and u.id != getattr(current_user, "id", None):
#         try:
#             f = db.query(models.Follow).filter(models.Follow.follower_id == current_user.id, models.Follow.following_id == u.id).first()
#             is_following = bool(f)
#         except:
#             is_following = False
#     # --- COUNT LIVE FROM DB, NO TRUST STORED COLUMN - FIXED INDENTATION ---
#     try:
#         followers_live = db.query(models.Follow).filter(models.Follow.following_id == u.id).count()
#     except:
#         followers_live = getattr(u, "followers_count", 0) or 0
#     try:
#         following_live = db.query(models.Follow).filter(models.Follow.follower_id == u.id).count()
#     except:
#         following_live = getattr(u, "following_count", 0) or 0
#     try:
#         total_likes_live = db.query(func.coalesce(func.sum(models.Video.like_count), 0)).filter(models.Video.owner_id == u.id).scalar() or 0
#     except:
#         total_likes_live = getattr(u, "total_likes", 0) or 0
#     raw = getattr(u, "avatar_url", "") or getattr(u, "profile_pic", "") or ""
#     avatar = full_avatar(raw)
#     return {
#         "id": u.id,
#         "username": u.username,
#         "email": getattr(u, "email", "") or "",
#         "bio": getattr(u, "bio", "") or "",
#         "avatar_url": avatar,
#         "profile_pic": avatar,
#         "is_verified": getattr(u, "is_verified", True),
#         "is_following": is_following,
#         "followers_count": int(followers_live),
#         "following_count": int(following_live),
#         "total_likes": int(total_likes_live),
#     }

# def _live_followers(db: Session, user_id: int):
#     try:
#         return db.query(models.Follow).filter(models.Follow.following_id == user_id).count()
#     except:
#         return 0

# def _live_following(db: Session, user_id: int):
#     try:
#         return db.query(models.Follow).filter(models.Follow.follower_id == user_id).count()
#     except:
#         return 0

# # =====================================================
# # USERS ROUTES - DEFINED BEFORE include_router(users) SO THEY WIN
# # =====================================================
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

# @app.get("/users/me")
# def get_me(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     u = db.query(models.User).filter(models.User.id == current_user.id).first()
#     if not u:
#         raise HTTPException(status_code=404, detail="User not found")
#     return _user_to_dict(u, db, current_user)

# @app.get("/users/{username}")
# def get_user_by_username(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     if username == "me":
#         u = db.query(models.User).filter(models.User.id == current_user.id).first()
#         return _user_to_dict(u, db, current_user)
#     u = db.query(models.User).filter(models.User.username == username).first()
#     if not u:
#         raise HTTPException(status_code=404, detail="User not found")
#     return _user_to_dict(u, db, current_user)

# @app.get("/users/{username}/liked")
# def get_liked(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     if not hasattr(models, "Like"):
#         return []
#     try:
#         target = db.query(models.User).filter(models.User.username == username).first()
#         if not target:
#             return []
#         likes = db.query(models.Like).filter(models.Like.user_id == target.id).all()
#         video_ids = [l.video_id for l in likes if getattr(l, "video_id", None)]
#         if not video_ids:
#             return []
#         vids = db.query(models.Video).filter(models.Video.id.in_(video_ids)).all()
#         return [_video_to_dict(v, db) for v in vids]
#     except Exception as e:
#         print("liked error:", e)
#         return []

# @app.get("/users/{username}/saved")
# def get_saved(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     SavedModel = getattr(models, "Saved", None) or getattr(models, "Save", None) or getattr(models, "Bookmark", None)
#     if not SavedModel:
#         return []
#     try:
#         target = db.query(models.User).filter(models.User.username == username).first()
#         if not target:
#             return []
#         if hasattr(SavedModel, "user_id"):
#             saved = db.query(SavedModel).filter(SavedModel.user_id == target.id).all()
#         else:
#             saved = db.query(SavedModel).filter(SavedModel.username == username).all()
#         video_ids = [getattr(s, "video_id", None) for s in saved if getattr(s, "video_id", None)]
#         if not video_ids:
#             return []
#         vids = db.query(models.Video).filter(models.Video.id.in_(video_ids)).all()
#         return [_video_to_dict(v, db) for v in vids]
#     except Exception as e:
#         print("saved error:", e)
#         return []

# @app.post("/users/me/avatar")
# def upload_avatar(file: UploadFile = File(...), db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     u = db.query(models.User).filter(models.User.id == current_user.id).first()
#     if not u:
#         raise HTTPException(status_code=404, detail="User not found")
#     old = getattr(u, "avatar_url", "") or ""
#     if old and old.startswith("/uploads/avatars/"):
#         try:
#             old_path = old.lstrip("/")
#             if os.path.exists(old_path):
#                 os.remove(old_path)
#         except:
#             pass
#     ext = "jpg"
#     if "." in (file.filename or ""):
#         ext = file.filename.split(".")[-1].lower()[:5]
#     filename = f"{u.id}_{uuid.uuid4().hex[:8]}.{ext}"
#     path = os.path.join("uploads/avatars", filename)
#     with open(path, "wb") as f:
#         shutil.copyfileobj(file.file, f)
#     url = f"/uploads/avatars/{filename}"
#     if hasattr(u, "avatar_url"):
#         u.avatar_url = url
#     if hasattr(u, "profile_pic"):
#         u.profile_pic = url
#     db.commit()
#     db.refresh(u)
#     return {"ok": True, "avatar_url": full_avatar(url), "profile_pic": full_avatar(url)}

# @app.put("/users/me")
# def update_me(data: dict, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     u = db.query(models.User).filter(models.User.id == current_user.id).first()
#     if not u:
#         raise HTTPException(status_code=404, detail="User not found")
#     if data.get("username"):
#         u.username = data["username"]
#     if "bio" in data and hasattr(u, "bio"):
#         u.bio = data["bio"]
#     if data.get("avatar_url") and hasattr(u, "avatar_url"):
#         u.avatar_url = data["avatar_url"]
#     if data.get("profile_pic") and hasattr(u, "profile_pic"):
#         u.profile_pic = data["profile_pic"]
#     db.commit()
#     db.refresh(u)
#     return {"ok": True, "username": u.username, "bio": getattr(u, "bio", ""), "avatar_url": full_avatar(getattr(u, "avatar_url", "")), "profile_pic": full_avatar(getattr(u, "profile_pic", "")), "id": u.id}

# @app.patch("/users/me")
# def update_me_patch(data: dict, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     return update_me(data, db, current_user)

# @app.post("/users/{username}/follow")
# def follow_user(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     target = db.query(models.User).filter(models.User.username == username).first()
#     if not target:
#         raise HTTPException(status_code=404, detail="User not found")
#     if target.id == current_user.id:
#         return {"ok": True, "is_following": False, "followers_count": _live_followers(db, target.id), "following_count": _live_following(db, target.id), "message": "Cannot follow yourself"}
#     if not hasattr(models, "Follow"):
#         raise HTTPException(status_code=500, detail="Follow model not added yet")
#     existing = db.query(models.Follow).filter(models.Follow.follower_id == current_user.id, models.Follow.following_id == target.id).first()
#     if existing:
#         return {"ok": True, "is_following": True, "followers_count": _live_followers(db, target.id), "following_count": _live_following(db, current_user.id)}
#     db.add(models.Follow(follower_id=current_user.id, following_id=target.id))
#     if hasattr(target, "followers_count"):
#         target.followers_count = (target.followers_count or 0) + 1
#     me = db.query(models.User).filter(models.User.id == current_user.id).first()
#     if me and hasattr(me, "following_count"):
#         me.following_count = (me.following_count or 0) + 1
#     db.commit()
#     return {"ok": True, "is_following": True, "followers_count": _live_followers(db, target.id), "following_count": _live_following(db, current_user.id)}

# @app.delete("/users/{username}/follow")
# def unfollow_user(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     target = db.query(models.User).filter(models.User.username == username).first()
#     if not target:
#         raise HTTPException(status_code=404, detail="User not found")
#     if not hasattr(models, "Follow"):
#         return {"ok": True, "is_following": False, "followers_count": _live_followers(db, target.id)}
#     existing = db.query(models.Follow).filter(models.Follow.follower_id == current_user.id, models.Follow.following_id == target.id).first()
#     if existing:
#         db.delete(existing)
#         if hasattr(target, "followers_count"):
#             target.followers_count = max(0, (target.followers_count or 0) - 1)
#         me = db.query(models.User).filter(models.User.id == current_user.id).first()
#         if me and hasattr(me, "following_count"):
#             me.following_count = max(0, (me.following_count or 0) - 1)
#         db.commit()
#     return {"ok": True, "is_following": False, "followers_count": _live_followers(db, target.id), "following_count": _live_following(db, current_user.id)}

# @app.post("/users/{username}/unfollow")
# def unfollow_alias(username: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     return unfollow_user(username, db, current_user)

# # =====================================================
# # OTHER ROUTERS - AFTER users routes, so users routes win
# # =====================================================
# app.include_router(auth.router)
# app.include_router(videos.router)
# app.include_router(users.router)
# if promote_router:
#     app.include_router(promote_router)
# app.include_router(admin_router)

# # @app.get("/test-follow-route")
# # def test_follow_route():
# #     return {"ok": True, "follow_route": "main.py follow dey alive"}


# from app.routers import wallet
# app.include_router(wallet.router)

# from app.routers import message
# app.include_router(message.router)

# from app.routers import stories
# app.include_router(stories.router)

# from app.routers import leaderboard
# app.include_router(leaderboard.router)

