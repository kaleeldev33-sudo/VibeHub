# from fastapi import APIRouter, Depends, HTTPException, Query
# from sqlalchemy.orm import Session
# from sqlalchemy import desc
# from app.database import get_db
# from app.models import User, Transaction
# from app.dependencies.auth import get_current_user

# router = APIRouter(prefix="/wallet", tags=["Wallet"])

# # --- Helper: never crash even if column miss ---
# def _bal(user: User):
#     return {
#         # "coins": getattr(user, "coins_balance", 0) or 0,
#         # "naira": getattr(user, "naira_balance", 0) or 0,
#         # "total_earnings": getattr(user, "total_earnings", 0) or 0,
#         # "total_views": getattr(user, "total_views", 0) or 0,
#     }

# @router.get("/me")
# def get_my_wallet(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     return _bal(current_user)

# @router.get("/all")
# def get_all_in_one(
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     # V1: ONE call for frontend - fast, no double fetch
#     bal = _bal(current_user)
#     txs = (
#         db.query(Transaction)
#         .filter(Transaction.user_id == current_user.id)
#         .order_by(Transaction.created_at.desc())
#         .limit(20)
#         .all()
#     )
#     return {**bal, "history": txs}

# @router.get("/history")
# def get_history(
#     limit: int = Query(20, le=50),
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
# ):
#     txs = (
#         db.query(Transaction)
#         .filter(Transaction.user_id == current_user.id)
#         .order_by(Transaction.created_at.desc())
#         .limit(limit)
#         .all()
#     )
#     return txs

# @router.post("/buy-coins")
# def buy_coins(amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     if amount <= 0:
#         raise HTTPException(status_code=400, detail="Amount must be > 0")
#     # 1 Naira = 1 Coin - Mock Opay for V1
#     current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) + amount
#     t = Transaction(
#         user_id=current_user.id,
#         type="buy_coins",
#         amount=amount,
#         description=f"Bought {amount} coins via Opay"
#     )
#     db.add(t)
#     db.commit()
#     db.refresh(current_user)
#     return {**_bal(current_user), "message": f"Successfully bought {amount} coins"}

# @router.post("/cashout")
# def cashout(amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     # V1 LOCKED - Sell/Cashout na V2. Keep endpoint but block am cleanly
#     raise HTTPException(status_code=400, detail="Cashout unlocks in V2 - keep earning coins for now")

# @router.get("/leaderboard")
# def get_leaderboard(db: Session = Depends(get_db)):
#     users = db.query(User).order_by(desc(User.total_views)).limit(10).all()
#     result = []
#     for i, u in enumerate(users):
#         result.append({
#             "rank": i + 1,
#             "name": getattr(u, "username", "user"),
#             "views": f"{getattr(u, 'total_views', 0) or 0} views",
#             "amount": f"{getattr(u, 'total_earnings', 0) or 0}%",
#             "icon": "🔥" if i < 3 else "",
#             "avatar": getattr(u, "avatar_url", None),
#         })
#     return result

# @router.post("/gift/{to_username}")
# def gift_coins(to_username: str, amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     if amount <= 0:
#         raise HTTPException(status_code=400, detail="Amount must be > 0")
#     if (getattr(current_user, "coins_balance", 0) or 0) < amount:
#         raise HTTPException(status_code=400, detail="Insufficient coins")

#     to_user = db.query(User).filter(User.username == to_username).first()
#     if not to_user:
#         raise HTTPException(status_code=404, detail="User not found")
#     if to_user.id == current_user.id:
#         raise HTTPException(status_code=400, detail="Cannot gift yourself")

#     current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) - amount

#     # 70% to receiver, 30% platform
#     receiver_amount = int(amount * 0.7)
#     platform_fee = amount - receiver_amount
#     to_user.naira_balance = (getattr(to_user, "naira_balance", 0) or 0) + receiver_amount
#     to_user.total_earnings = (getattr(to_user, "total_earnings", 0) or 0) + receiver_amount

#     t1 = Transaction(user_id=current_user.id, type="gift_sent", amount=-amount, description=f"Gift {amount} coins to {to_username}")
#     t2 = Transaction(user_id=to_user.id, type="gift_received", amount=receiver_amount, description=f"Gift from {current_user.username} - {receiver_amount}")

#     db.add_all([t1, t2])
#     db.commit()
#     db.refresh(current_user)

#     return {
#         "message": f"Gifted {amount} coins to {to_username}",
#         "coins_left": getattr(current_user, "coins_balance", 0) or 0,
#         "platform_fee": platform_fee,
#         "receiver_got": receiver_amount
#     }





from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_
from datetime import datetime, date
from app.database import get_db
from app.models import User, Transaction, Like, VideoView
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/wallet", tags=["Wallet"])

def _bal(user: User):
    return {
        "coins": getattr(user, "coins_balance", 0) or 0,
        "naira": getattr(user, "naira_balance", 0) or 0,
        "total_earnings": getattr(user, "total_earnings", 0) or 0,
        "total_views": getattr(user, "total_views", 0) or 0,
    }

def _today_start():
    return datetime.combine(date.today(), datetime.min.time())

@router.get("/me")
def get_my_wallet(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return _bal(current_user)

@router.get("/all")
def get_all_in_one(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    bal = _bal(current_user)
    txs = db.query(Transaction).filter(Transaction.user_id == current_user.id).order_by(Transaction.created_at.desc()).limit(20).all()
    return {**bal, "history": txs}

@router.get("/history")
def get_history(limit: int = Query(20, le=50), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    txs = db.query(Transaction).filter(Transaction.user_id == current_user.id).order_by(Transaction.created_at.desc()).limit(limit).all()
    return txs

@router.get("/tasks")
def get_tasks(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    today = _today_start()
    watch_count = db.query(VideoView).filter(VideoView.user_id == current_user.id, VideoView.created_at >= today).count()
    like_count = db.query(Like).filter(Like.user_id == current_user.id, or_(Like.created_at >= today, Like.created_at == None)).count()
    claimed = {t.type for t in db.query(Transaction).filter(Transaction.user_id == current_user.id, Transaction.created_at >= today, Transaction.type.like("task_%")).all()}
    return [
        {"id": 1, "key": "watch_5", "title": "Watch 5 Videos", "reward": 200, "progress": min(100, int(watch_count / 5 * 100)), "done": "task_watch_5" in claimed, "count": watch_count},
        {"id": 2, "key": "like_10", "title": "Like 10 Videos", "reward": 150, "progress": min(100, int(like_count / 10 * 100)), "done": "task_like_10" in claimed, "count": like_count},
        {"id": 3, "key": "invite_friend", "title": "Invite Friend", "reward": 500, "progress": 0, "done": "task_invite_friend" in claimed, "count": 0, "locked": True},
        {"id": 4, "key": "daily_checkin", "title": "Daily Check-In", "reward": 50, "progress": 100, "done": "task_daily_checkin" in claimed, "count": 1},
    ]

@router.post("/claim/{task_key}")
def claim_task(task_key: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    today = _today_start()
    exists = db.query(Transaction).filter(Transaction.user_id == current_user.id, Transaction.type == f"task_{task_key}", Transaction.created_at >= today).first()
    if exists:
        raise HTTPException(status_code=400, detail="You don claim am already today")
    if task_key == "watch_5":
        count = db.query(VideoView).filter(VideoView.user_id == current_user.id, VideoView.created_at >= today).count()
        if count < 5:
            raise HTTPException(status_code=400, detail=f"You never watch 5 videos yet. You watch {count}/5")
        reward = 200
        title = "Watch 5 Videos"
    elif task_key == "like_10":
        count = db.query(Like).filter(Like.user_id == current_user.id, or_(Like.created_at >= today, Like.created_at == None)).count()
        if count < 10:
            raise HTTPException(status_code=400, detail=f"You never like 10 videos yet. You like {count}/10")
        reward = 150
        title = "Like 10 Videos"
    elif task_key == "daily_checkin":
        reward = 50
        title = "Daily Check-In"
    elif task_key == "invite_friend":
        raise HTTPException(status_code=400, detail="Invite Friend need invite tracking - coming in V2")
    else:
        raise HTTPException(status_code=400, detail="Unknown task")
    current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) + reward
    t = Transaction(user_id=current_user.id, type=f"task_{task_key}", amount=reward, description=f"Task: {title}")
    db.add(t)
    db.commit()
    db.refresh(current_user)
    return {**_bal(current_user), "message": f"Claimed {reward} coins for {title}"}

@router.post("/buy-coins")
def buy_coins(amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be > 0")
    current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) + amount
    t = Transaction(user_id=current_user.id, type="buy_coins", amount=amount, description=f"Bought {amount} coins via Opay")
    db.add(t)
    db.commit()
    db.refresh(current_user)
    return {**_bal(current_user), "message": f"Successfully bought {amount} coins"}

@router.post("/cashout")
def cashout(amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    raise HTTPException(status_code=400, detail="Cashout unlocks in V2 - keep earning coins for now")

@router.get("/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    users = db.query(User).order_by(desc(User.total_views)).limit(10).all()
    result = []
    for i, u in enumerate(users):
        result.append({
            "rank": i + 1,
            "name": getattr(u, "username", "user"),
            "views": f"{getattr(u, 'total_views', 0) or 0} views",
            "amount": f"{getattr(u, 'total_earnings', 0) or 0}%",
            "icon": "🔥" if i < 3 else "",
            "avatar": getattr(u, "avatar_url", None),
        })
    return result

@router.post("/gift/{to_username}")
def gift_coins(to_username: str, amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be > 0")
    if (getattr(current_user, "coins_balance", 0) or 0) < amount:
        raise HTTPException(status_code=400, detail="Insufficient coins")
    to_user = db.query(User).filter(User.username == to_username).first()
    if not to_user:
        raise HTTPException(status_code=404, detail="User not found")
    if to_user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot gift yourself")
    current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) - amount
    receiver_amount = int(amount * 0.7)
    platform_fee = amount - receiver_amount
    to_user.naira_balance = (getattr(to_user, "naira_balance", 0) or 0) + receiver_amount
    to_user.total_earnings = (getattr(to_user, "total_earnings", 0) or 0) + receiver_amount
    t1 = Transaction(user_id=current_user.id, type="gift_sent", amount=-amount, description=f"Gift {amount} coins to {to_username}")
    t2 = Transaction(user_id=to_user.id, type="gift_received", amount=receiver_amount, description=f"Gift from {current_user.username} - {receiver_amount}")
    db.add_all([t1, t2])
    db.commit()
    db.refresh(current_user)
    return {
        "message": f"Gifted {amount} coins to {to_username}",
        "coins_left": getattr(current_user, "coins_balance", 0) or 0,
        "platform_fee": platform_fee,
        "receiver_got": receiver_amount
    }
    
    # ✅ Alias so Promote frontend GET /wallet/balance go work
@router.get("/balance")
def get_balance_alias(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return {**_bal(current_user), "balance": getattr(current_user, "naira_balance", 0) or 0}