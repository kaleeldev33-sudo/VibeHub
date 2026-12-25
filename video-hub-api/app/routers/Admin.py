from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime
from app.database import get_db
from app.models import User, Video, Promotion
from app.dependencies.auth import get_current_user

# Try Cashout model - if you never create am, e go still work, cashouts go return []
try:
    from app.models import Cashout
    HAS_CASHOUT = True
except Exception:
    Cashout = None
    HAS_CASHOUT = False

router = APIRouter(prefix="/admin", tags=["admin"])

def require_admin(current_user: User = Depends(get_current_user)):
    is_admin = getattr(current_user, "is_admin", False)
    if (current_user.username or "").lower() != "kaleel_dev" and not is_admin:
        raise HTTPException(status_code=403, detail="Admin only")
    return current_user

def full_avatar(url, base="http://127.0.0.1:8000"):
    if not url:
        return ""
    if url.startswith("http") or url.startswith("data:") or url.startswith("blob:"):
        return url
    return f"{base}{url if url.startswith('/') else '/' + url}"

# ============ 1. STATS ============
@router.get("/stats")
def get_stats(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    total_users = db.query(User).count()
    total_videos = db.query(Video).count()
    total_coins = db.query(func.coalesce(func.sum(User.coins_balance), 0)).scalar() or 0
    total_naira_promoted = db.query(func.coalesce(func.sum(Promotion.amount), 0)).scalar() or 0
    total_promotions = db.query(Promotion).count()
    promoted_videos = db.query(Video).filter(Video.is_promoted == 1).count()
    total_views = db.query(func.coalesce(func.sum(User.total_views), 0)).scalar() or 0

    pending_cashouts = 0
    if HAS_CASHOUT:
        try:
            pending_cashouts = db.query(Cashout).filter(Cashout.status == "pending").count()
        except:
            pending_cashouts = 0

    return {
        "total_users": total_users,
        "total_videos": total_videos,
        "total_coins": int(total_coins),
        "total_naira_promoted": int(total_naira_promoted),
        "total_promotions": total_promotions,
        "promoted_videos": promoted_videos,
        "total_views": int(total_views),
        "pending_cashouts": pending_cashouts,
    }

# ============ 2. USERS ============
@router.get("/users")
def get_users(search: str = "", limit: int = 100, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    q = db.query(User).order_by(desc(User.coins_balance))
    if search:
        q = q.filter(User.username.ilike(f"%{search}%"))
    users = q.limit(limit).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "email": getattr(u, "email", ""),
            "avatar": full_avatar(getattr(u, "avatar_url", "") or getattr(u, "profile_pic", "") or ""),
            "coins_balance": int(u.coins_balance or 0),
            "naira_balance": int(getattr(u, "naira_balance", 0) or 0),
            "total_views": int(u.total_views or 0),
            "is_blocked": bool(getattr(u, "is_blocked", False) or getattr(u, "is_banned", False)),
            "is_admin": bool(getattr(u, "is_admin", False)),
            "created_at": str(getattr(u, "created_at", "") or ""),
        }
        for u in users
    ]

@router.post("/users/{user_id}/block")
def block_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if (u.username or "").lower() == "kaleel_dev" or u.id == admin.id:
        raise HTTPException(status_code=403, detail="You cannot block admin account")
    if hasattr(u, "is_blocked"):
        u.is_blocked = True
    if hasattr(u, "is_banned"):
        u.is_banned = True
    db.commit()
    return {"message": f"{u.username} blocked", "status": "success"}

@router.post("/users/{user_id}/unblock")
def unblock_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if hasattr(u, "is_blocked"):
        u.is_blocked = False
    if hasattr(u, "is_banned"):
        u.is_banned = False
    db.commit()
    return {"message": f"{u.username} unblocked", "status": "success"}

@router.post("/users/{user_id}/add-coins")
def add_coins(user_id: int, data: dict, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    amount = int(data.get("amount") or data.get("coins") or 0)
    u.coins_balance = (u.coins_balance or 0) + amount
    db.commit()
    return {"message": f"Added {amount} coins to {u.username}", "coins_balance": u.coins_balance}

@router.post("/users/{user_id}/add-naira")
def add_naira(user_id: int, data: dict, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    amount = int(data.get("amount") or 0)
    u.naira_balance = (getattr(u, "naira_balance", 0) or 0) + amount
    db.commit()
    return {"message": f"Added ₦{amount} to {u.username}", "naira_balance": u.naira_balance}

# ============ 3. VIDEOS ============
@router.get("/videos")
def get_videos(search: str = "", limit: int = 100, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    q = db.query(Video).order_by(desc(Video.id))
    if search:
        q = q.filter(Video.title.ilike(f"%{search}%"))
    videos = q.limit(limit).all()
    out = []
    for v in videos:
        owner = db.query(User).filter(User.id == v.owner_id).first()
        out.append({
            "id": v.id,
            "title": getattr(v, "title", "") or getattr(v, "caption", "") or "No title",
            "caption": getattr(v, "caption", "") or getattr(v, "title", "") or "",
            "video_url": getattr(v, "video_url", "") or "",
            "owner_username": owner.username if owner else "Unknown",
            "owner_id": v.owner_id,
            "view_count": int(getattr(v, "view_count", 0) or getattr(v, "views", 0) or 0),
            "like_count": int(getattr(v, "like_count", 0) or getattr(v, "likes", 0) or 0),
            "is_promoted": bool(getattr(v, "is_promoted", 0)),
            "promoted_budget": int(getattr(v, "promoted_budget", 0) or 0),
            "created_at": str(getattr(v, "created_at", "") or ""),
        })
    return out

@router.delete("/videos/{video_id}")
def delete_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    v = db.query(Video).filter(Video.id == video_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Video not found")
    db.delete(v)
    db.commit()
    return {"message": "Video deleted", "status": "success"}

@router.post("/videos/{video_id}/unpromote")
def unpromote_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    v = db.query(Video).filter(Video.id == video_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Video not found")
    v.is_promoted = 0
    db.commit()
    return {"message": "Promotion removed", "status": "success"}

# ============ 4. PROMOTIONS ============
@router.get("/promotions")
def get_promotions(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    promos = db.query(Promotion).order_by(desc(Promotion.id)).limit(100).all()
    out = []
    for p in promos:
        u = db.query(User).filter(User.id == p.user_id).first()
        v = db.query(Video).filter(Video.id == p.video_id).first()
        out.append({
            "id": p.id,
            "video_id": p.video_id,
            "video_title": getattr(v, "title", "") or getattr(v, "caption", "") or f"Video #{p.video_id}",
            "username": u.username if u else "Unknown",
            "user_id": p.user_id,
            "amount": int(getattr(p, "amount", 0) or getattr(p, "budget", 0) or 0),
            "budget": int(getattr(p, "budget", 0) or getattr(p, "amount", 0) or 0),
            "goal": str(getattr(p, "goal", "") or ""),
            "status": str(getattr(p, "status", "active") or "active"),
            "created_at": str(getattr(p, "created_at", "") or ""),
        })
    return out

# ============ 5. CASHOUTS (Level 2) ============
@router.get("/cashouts")
def get_cashouts(db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    if not HAS_CASHOUT:
        return []
    try:
        items = db.query(Cashout).order_by(desc(Cashout.id)).limit(100).all()
    except Exception:
        return []
    out = []
    for c in items:
        u = db.query(User).filter(User.id == getattr(c, "user_id", 0)).first()
        out.append({
            "id": c.id,
            "user_id": getattr(c, "user_id", 0),
            "username": u.username if u else "Unknown",
            "coins": int(getattr(c, "coins", 0) or getattr(c, "amount_coins", 0) or 0),
            "naira": int(getattr(c, "naira", 0) or getattr(c, "amount_naira", 0) or getattr(c, "amount", 0) or 0),
            "account_number": str(getattr(c, "account_number", "") or ""),
            "bank": str(getattr(c, "bank", "") or getattr(c, "bank_name", "") or ""),
            "account_name": str(getattr(c, "account_name", "") or ""),
            "status": str(getattr(c, "status", "pending") or "pending"),
            "created_at": str(getattr(c, "created_at", "") or ""),
        })
    return out

@router.post("/cashouts/{cashout_id}/approve")
def approve_cashout(cashout_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    if not HAS_CASHOUT:
        raise HTTPException(status_code=404, detail="Cashout model not created yet")
    c = db.query(Cashout).filter(Cashout.id == cashout_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Cashout not found")
    c.status = "approved"
    # Deduct coins from user - Level 2 cashout
    u = db.query(User).filter(User.id == c.user_id).first()
    if u:
        coins = int(getattr(c, "coins", 0) or 0)
        u.coins_balance = max(0, (u.coins_balance or 0) - coins)
    db.commit()
    return {"message": "Cashout approved - pay user to Naira account now", "status": "success"}

@router.post("/cashouts/{cashout_id}/reject")
def reject_cashout(cashout_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    if not HAS_CASHOUT:
        raise HTTPException(status_code=404, detail="Cashout model not created yet")
    c = db.query(Cashout).filter(Cashout.id == cashout_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Cashout not found")
    c.status = "rejected"
    db.commit()
    return {"message": "Cashout rejected", "status": "success"}

# ============ 6. MISSING ADMIN ACTIONS ============
@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if u.username == "kaleel_dev" or u.id == admin.id:
        raise HTTPException(status_code=403, detail="You cannot delete admin account")
    db.delete(u)
    db.commit()
    return {"message": "User deleted", "status": "success"}

@router.post("/users/{user_id}/make-admin")
def make_admin(user_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if not hasattr(u, "is_admin"):
        raise HTTPException(status_code=400, detail="is_admin column not in User model")
    u.is_admin = True
    db.commit()
    return {"message": f"{u.username} is now admin", "status": "success"}

@router.post("/videos/{video_id}/approve")
def approve_video(video_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    v = db.query(Video).filter(Video.id == video_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Video not found")
    if hasattr(v, "is_approved"):
        v.is_approved = True
    if hasattr(v, "status"):
        v.status = "approved"
    db.commit()
    return {"message": "Video approved", "status": "success"}

@router.post("/promotions/{promo_id}/approve")
def approve_promotion(promo_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    p = db.query(Promotion).filter(Promotion.id == promo_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Promotion not found")
    if hasattr(p, "status"):
        p.status = "approved"
    v = db.query(Video).filter(Video.id == p.video_id).first()
    if v and hasattr(v, "is_promoted"):
        v.is_promoted = 1
    db.commit()
    return {"message": "Promotion approved", "status": "success"}

@router.post("/promotions/{promo_id}/reject")
def reject_promotion(promo_id: int, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    p = db.query(Promotion).filter(Promotion.id == promo_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Promotion not found")
    if hasattr(p, "status"):
        p.status = "rejected"
    v = db.query(Video).filter(Video.id == p.video_id).first()
    if v and hasattr(v, "is_promoted"):
        v.is_promoted = 0
    db.commit()
    return {"message": "Promotion rejected", "status": "success"}