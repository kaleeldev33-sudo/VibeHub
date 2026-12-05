



# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session
# from app.database import get_db
# from app.models import User, Video, Promotion
# from app.dependencies.auth import get_current_user

# router = APIRouter(prefix="/admin", tags=["Admin"])

# ADMIN_USERNAMES = ["kaleel_dev"]

# def require_admin(current_user: User = Depends(get_current_user)):
#     if not current_user.is_admin:
#         raise HTTPException(status_code=403, detail="Admin only kaleel_dev only")
#     return current_user

# @router.get("/stats")
# def get_stats(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     total_users = db.query(User).count()
#     total_videos = db.query(Video).count()
#     pending_videos = db.query(Video).filter(Video.status == "pending").count()
#     total_promotions = db.query(Promotion).count()
#     return {
#         "total_users": total_users,
#         "total_videos": total_videos,
#         "pending_videos": pending_videos,
#         "total_promotions": total_promotions
#     }

# @router.get("/videos")
# def get_pending_videos(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     videos = db.query(Video).filter(Video.status == "pending").order_by(Video.created_at.desc()).all()
#     result = []
#     for v in videos:
#         owner = db.query(User).filter(User.id == v.owner_id).first()
#         result.append({
#             "id": v.id,
#             "title": v.title,
#             "description": v.description,
#             "video_url": v.video_url,
#             "owner_id": v.owner_id,
#             "owner_username": owner.username if owner else "Unknown",
#             "status": v.status,
#             "is_approved": v.is_approved,
#             "created_at": v.created_at
#         })
#     return result

# @router.get("/users")
# def get_all_users(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     users = db.query(User).order_by(User.created_at.desc()).all()
#     return users

# @router.put("/videos/{video_id}/approve")
# def approve_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     video.is_approved = True
#     video.status = "approved"
#     db.commit()
#     return {"message": "Video approved", "video_id": video_id}

# @router.put("/videos/{video_id}/reject")
# def reject_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     video.is_approved = False
#     video.status = "rejected"
#     db.commit()
#     return {"message": "Video rejected", "video_id": video_id}

# @router.delete("/videos/{video_id}")
# def delete_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     video = db.query(Video).filter(Video.id == video_id).first()
#     if not video:
#         raise HTTPException(status_code=404, detail="Video not found")
#     db.delete(video)
#     db.commit()
#     return {"message": "Video deleted"}

# @router.put("/users/{user_id}/make-pro")
# def make_pro(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     user = db.query(User).filter(User.id == user_id).first()
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
#     user.is_pro = True
#     db.commit()
#     return {"message": f"{user.username} is now PRO"}

# @router.put("/users/{user_id}/make-admin")
# def make_admin(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     user = db.query(User).filter(User.id == user_id).first()
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
#     user.is_admin = True
#     user.is_pro = True
#     db.commit()
#     return {"message": f"{user.username} is now Admin"}
# @router.delete("/users/{user_id}")
# def delete_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
#     user = db.query(User).filter(User.id == user_id).first()
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
#     if user.id == admin.id:
#         raise HTTPException(status_code=400, detail="Cannot delete yourself")
#     db.delete(user)
#     db.commit()
#     return {"message": "User deleted"}


from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import User, Video, Promotion
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/admin", tags=["Admin"])

def require_admin(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin only kaleel_dev only")
    return current_user

@router.get("/stats")
def get_stats(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    total_users = db.query(User).count()
    total_videos = db.query(Video).count()
    pending_videos = db.query(Video).filter(Video.status == "pending").count()
    total_promotions = db.query(Promotion).count()
    # ✅ Revenue = sum of Promotion.amount (your real field)
    revenue = db.query(func.coalesce(func.sum(Promotion.amount), 0)).scalar() or 0
    return {
        "total_users": total_users, "users": total_users,
        "total_videos": total_videos, "videos": total_videos,
        "pending_videos": pending_videos,
        "total_promotions": total_promotions, "promos": total_promotions, "promotions": total_promotions,
        "revenue": int(revenue),
    }

@router.get("/videos")
def get_pending_videos(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    videos = db.query(Video).filter(Video.status == "pending").order_by(Video.created_at.desc()).all()
    result = []
    for v in videos:
        owner = db.query(User).filter(User.id == v.owner_id).first()
        result.append({"id": v.id, "title": v.title, "description": v.description, "video_url": v.video_url, "owner_id": v.owner_id, "owner_username": owner.username if owner else "Unknown", "status": v.status, "is_approved": v.is_approved, "created_at": v.created_at})
    return result

@router.get("/promotions")
def get_promotions(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    promos = db.query(Promotion).order_by(Promotion.id.desc()).all()
    out = []
    for p in promos:
        user = db.query(User).filter(User.id == p.user_id).first() if p.user_id else None
        video = db.query(Video).filter(Video.id == p.video_id).first() if p.video_id else None
        out.append({"id": p.id, "video_id": p.video_id, "video_title": video.title if video else None, "video_url": video.video_url if video else None, "user_id": p.user_id, "username": user.username if user else "Unknown", "owner_username": user.username if user else "Unknown", "budget": p.budget or p.amount or 0, "amount": p.amount or p.budget or 0, "goal": p.goal or "views", "views": p.views or 0, "status": p.status or "active", "created_at": p.created_at})
    return out

@router.put("/promotions/{promo_id}/approve")
def approve_promo(promo_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    p = db.query(Promotion).filter(Promotion.id == promo_id).first()
    if not p: raise HTTPException(status_code=404, detail="Promotion not found")
    p.status = "approved"
    db.commit()
    return {"message": "Promotion approved", "id": promo_id, "status": "approved"}

@router.put("/promotions/{promo_id}/reject")
def reject_promo(promo_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    p = db.query(Promotion).filter(Promotion.id == promo_id).first()
    if not p: raise HTTPException(status_code=404, detail="Promotion not found")
    p.status = "rejected"
    db.commit()
    return {"message": "Promotion rejected", "id": promo_id, "status": "rejected"}

@router.get("/users")
def get_all_users(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    return db.query(User).order_by(User.created_at.desc()).all()

@router.put("/videos/{video_id}/approve")
def approve_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video: raise HTTPException(status_code=404, detail="Video not found")
    video.is_approved = True
    video.status = "approved"
    db.commit()
    return {"message": "Video approved", "video_id": video_id}

@router.put("/videos/{video_id}/reject")
def reject_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video: raise HTTPException(status_code=404, detail="Video not found")
    video.is_approved = False
    video.status = "rejected"
    db.commit()
    return {"message": "Video rejected", "video_id": video_id}

@router.delete("/videos/{video_id}")
def delete_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video: raise HTTPException(status_code=404, detail="Video not found")
    db.delete(video)
    db.commit()
    return {"message": "Video deleted"}

@router.put("/users/{user_id}/make-pro")
def make_pro(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user: raise HTTPException(status_code=404, detail="User not found")
    user.is_pro = True
    db.commit()
    return {"message": f"{user.username} is now PRO", "is_pro": True}

@router.put("/users/{user_id}/make-admin")
def make_admin(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user: raise HTTPException(status_code=404, detail="User not found")
    user.is_admin = True
    user.is_pro = True
    db.commit()
    return {"message": f"{user.username} is now Admin", "is_admin": True}

@router.post("/users/{user_id}/toggle-pro")
def toggle_pro_alias(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user: raise HTTPException(status_code=404, detail="User not found")
    user.is_pro = not user.is_pro
    db.commit()
    return {"is_pro": user.is_pro}

@router.post("/users/{user_id}/toggle-admin")
def toggle_admin_alias(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user: raise HTTPException(status_code=404, detail="User not found")
    user.is_admin = not user.is_admin
    db.commit()
    return {"is_admin": user.is_admin}

@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user: raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id: raise HTTPException(status_code=400, detail="Cannot delete yourself")
    db.delete(user)
    db.commit()
    return {"message": "User deleted"}