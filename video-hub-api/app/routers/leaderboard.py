# from fastapi import APIRouter, Depends
# from sqlalchemy.orm import Session
# from app.database import get_db
# from app import crud, schemas
# from app.dependencies.auth import get_current_user

# router = APIRouter(prefix="/leaderboard", tags=["leaderboard"])

# @router.get("", response_model=list[schemas.LeaderboardOut])
# def leaderboard(period: str = "weekly", limit: int = 20, db: Session = Depends(get_db)):
#     return crud.get_leaderboard(db, period=period, limit=limit)

# @router.get("/promoted")
# def promoted_videos(db: Session = Depends(get_db)):
#     videos = crud.get_promoted_videos(db)
#     return videos

# @router.post("/promote", response_model=schemas.PromotionOut)
# def promote_video(data: schemas.PromotionCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     promo = crud.create_promotion(db, user_id=current_user.id, data=data)
#     if not promo:
#         from fastapi import HTTPException
#         raise HTTPException(status_code=404, detail="Video not found or not yours")
#     return promo

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from app.database import get_db
from app import models
from app.routers.auth import get_current_user

router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])

BASE_URL = "http://127.0.0.1:8000"

def full_avatar(url):
    if not url:
        return ""
    if url.startswith("http") or url.startswith("data:") or url.startswith("blob:"):
        return url
    return f"{BASE_URL}{url if url.startswith('/') else '/' + url}"

@router.get("")
def get_leaderboard(period: str = "weekly", limit: int = 20, db: Session = Depends(get_db)):
    now = datetime.utcnow()
    if period == "daily":
        start = now - timedelta(days=1)
    elif period == "monthly":
        start = now - timedelta(days=30)
    else:
        start = now - timedelta(days=7)

    users = db.query(models.User).order_by(
        models.User.coins_balance.desc(),
        models.User.total_views.desc()
    ).limit(limit).all()

    result = []
    for i, u in enumerate(users, start=1):
        try:
            video_ids = [v.id for v in db.query(models.Video).filter(models.Video.owner_id == u.id).all()]
            period_views = 0
            if video_ids:
                period_views = db.query(models.VideoView).filter(
                    models.VideoView.video_id.in_(video_ids),
                    models.VideoView.created_at >= start
                ).count()
        except:
            period_views = 0

        coins = (u.coins_balance or 0) + int(period_views * 0.5)

        try:
            total_likes = db.query(func.coalesce(func.sum(models.Video.like_count), 0)).filter(models.Video.owner_id == u.id).scalar() or 0
        except:
            total_likes = getattr(u, "total_likes", 0) or 0

        try:
            videos_count = db.query(models.Video).filter(models.Video.owner_id == u.id).count()
        except:
            videos_count = 0

        raw = getattr(u, "avatar_url", "") or getattr(u, "profile_pic", "") or ""
        avatar = full_avatar(raw)

        result.append({
            "rank": i,
            "user_id": u.id,
            "username": u.username,
            "avatar_url": avatar,
            "profile_pic": avatar,
            "coins": int(coins),
            "total_views": int(u.total_views or 0),
            "period_views": int(period_views),
            "total_likes": int(total_likes),
            "videos_count": int(videos_count),
            "is_verified": getattr(u, "is_verified", True),
        })
    return result