# from fastapi import APIRouter, Depends
# from..dependencies.auth import get_current_user
# from.. import models

# router = APIRouter(prefix="/promote", tags=["promote"])

# @router.post("/{video_id}")
# def promote_video(video_id: int, data: dict, current_user = Depends(get_current_user)):
#     return {"message": f"Video {video_id} promoted with budget {data['budget']} for {data['goal']}", "status": "success"}


from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Video, Promotion
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/promote", tags=["promote"])

@router.post("/{video_id}")
def promote_video(video_id: int, data: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    video = db.query(Video).filter(Video.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    # Accept BOTH formats from frontend: {budget, goal} OR {views, amount}
    budget = data.get("budget") or data.get("amount") or data.get("price") or 0
    views = data.get("views") or 0
    goal = data.get("goal") or data.get("plan") or "views"
    if views and not data.get("goal"):
        goal = f"{views} views"
    try:
        budget = int(budget)
    except:
        budget = 0
    if budget <= 0:
        raise HTTPException(status_code=400, detail="Invalid budget")

    # ✅ USE YOUR REAL FIELD: naira_balance, not balance
    user = db.query(User).filter(User.id == current_user.id).first()
    bal = user.naira_balance or 0
    if bal < budget:
        raise HTTPException(status_code=400, detail="Insufficient balance")
    user.naira_balance = bal - budget

    video.is_promoted = 1
    video.promoted_budget = budget
    video.promotion_goal = str(goal)

    # ✅ Save BOTH amount and budget so Admin go see am any way
    promo = Promotion(video_id=video_id, user_id=current_user.id, amount=budget, budget=budget, goal=str(goal), views=int(views) if views else 0, status="active")
    db.add(promo)
    
    db.commit()
    return {"message": f"Video {video_id} promoted with budget {budget} for {goal}", "status": "success", "budget": budget, "amount": budget, "goal": str(goal)}


