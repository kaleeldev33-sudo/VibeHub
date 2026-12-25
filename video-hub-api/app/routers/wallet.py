
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, or_, func, distinct
from datetime import datetime, date
from app import models

import os
import uuid
import requests
from pydantic import BaseModel
from app.database import get_db
from app.models import User, Transaction, Like, VideoView, Video, Comment, Follow
from app.dependencies.auth import get_current_user

router = APIRouter(prefix="/wallet", tags=["Wallet"])

# ADDED: Only for Top Up - Paystack
PAYSTACK_SECRET = os.getenv("PAYSTACK_SECRET", "")
PAYSTACK_BASE = "https://api.paystack.co"

# ADDED: Top Up packages - same as frontend
PACKAGES = [
    {"id": "p500", "naira": 500, "coins": 350, "tag": ""},
    {"id": "p1000", "naira": 1000, "coins": 750, "tag": "Popular"},
    {"id": "p2500", "naira": 2500, "coins": 2000, "tag": "Best Value"},
    {"id": "p5000", "naira": 5000, "coins": 4500, "tag": "Whale +35%"},
]

class TopUpInitIn(BaseModel):
    package_id: str

class TopUpVerifyIn(BaseModel):
    reference: str
    demo: bool = False

def _bal(user: User):
    return {
        "coins": getattr(user, "coins_balance", 0) or 0,
        "naira": getattr(user, "naira_balance", 0) or 0,
        "total_earnings": getattr(user, "total_earnings", 0) or 0,
        "total_views": getattr(user, "total_views", 0) or 0,
    }

def _today_start():
    return datetime.combine(date.today(), datetime.min.time())

def _get_watch_count(db: Session, user_id: int, today):
    result = db.query(func.count(distinct(VideoView.video_id))).filter(
        VideoView.user_id == user_id,
        VideoView.created_at >= today,
        VideoView.video_id != None
    ).scalar()
    return result or 0

def _get_like_count(db: Session, user_id: int, today):
    result = db.query(func.count(distinct(Like.video_id))).filter(
        Like.user_id == user_id,
        or_(Like.created_at >= today, Like.created_at == None),
        Like.video_id != None
    ).scalar()
    return result or 0

# ADDED: Helpers for new tasks - real counts, not fake
def _get_post_count(db: Session, user_id: int, today):
    try:
        result = db.query(func.count(Video.id)).filter(Video.owner_id == user_id, Video.created_at >= today).scalar()
        return result or 0
    except Exception:
        return 0

def _get_comment_count(db: Session, user_id: int, today):
    try:
        result = db.query(func.count(Comment.id)).filter(Comment.user_id == user_id, Comment.created_at >= today).scalar()
        return result or 0
    except Exception:
        return 0

def _get_follow_count(db: Session, user_id: int, today):
    try:
        result = db.query(func.count(Follow.id)).filter(Follow.follower_id == user_id, Follow.created_at >= today).scalar()
        return result or 0
    except Exception:
        return 0

def _tx_kwargs(**kwargs):
    # Safe: only use columns wey your Transaction table really get
    try:
        allowed = {c.name for c in Transaction.__table__.columns}
    except Exception:
        allowed = {"user_id", "type", "amount", "description"}
    return {k: v for k, v in kwargs.items() if k in allowed}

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
    watch_count = _get_watch_count(db, current_user.id, today)
    like_count = _get_like_count(db, current_user.id, today)
    # ADDED: New counts
    post_count = _get_post_count(db, current_user.id, today)
    comment_count = _get_comment_count(db, current_user.id, today)
    follow_count = _get_follow_count(db, current_user.id, today)
    claimed = {t.type for t in db.query(Transaction).filter(Transaction.user_id == current_user.id, Transaction.created_at >= today, Transaction.type.like("task_%")).all()}
    return [
        {"id": 1, "key": "watch_5", "title": "Watch 5 Videos", "reward": 20, "progress": min(100, int(watch_count / 5 * 100)), "done": "task_watch_5" in claimed, "count": watch_count, "watched": watch_count, "needed": 5},
        {"id": 2, "key": "like_10", "title": "Like 10 Videos", "reward": 15, "progress": min(100, int(like_count / 10 * 100)), "done": "task_like_10" in claimed, "count": like_count, "watched": like_count, "needed": 10},
        {"id": 3, "key": "invite_friend", "title": "Invite Friend", "reward": 500, "progress": 0, "done": "task_invite_friend" in claimed, "count": 0, "watched": 0, "needed": 1, "locked": True},
        {"id": 4, "key": "daily_checkin", "title": "Daily Check-In", "reward": 10, "progress": 100, "done": "task_daily_checkin" in claimed, "count": 1, "watched": 1, "needed": 1},
        # ADDED: 4 new tasks
        {"id": 5, "key": "post_1", "title": "Post 1 Video", "reward": 50, "progress": min(100, int(post_count / 1 * 100)), "done": "task_post_1" in claimed, "count": post_count, "watched": post_count, "needed": 1},
        {"id": 6, "key": "comment_3", "title": "Comment on 3 Videos", "reward": 15, "progress": min(100, int(comment_count / 3 * 100)), "done": "task_comment_3" in claimed, "count": comment_count, "watched": comment_count, "needed": 3},
        {"id": 7, "key": "share_1", "title": "Share 1 Video", "reward": 10, "progress": 100, "done": "task_share_1" in claimed, "count": 1, "watched": 1, "needed": 1},
        {"id": 8, "key": "follow_2", "title": "Follow 2 Creators", "reward": 20, "progress": min(100, int(follow_count / 2 * 100)), "done": "task_follow_2" in claimed, "count": follow_count, "watched": follow_count, "needed": 2},
    ]

@router.post("/claim/{task_key}")
def claim_task(task_key: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    today = _today_start()
    exists = db.query(Transaction).filter(Transaction.user_id == current_user.id, Transaction.type == f"task_{task_key}", Transaction.created_at >= today).first()
    if exists:
        raise HTTPException(status_code=400, detail="You don claim am already today")
    if task_key == "watch_5":
        count = _get_watch_count(db, current_user.id, today)
        if count < 5:
            raise HTTPException(status_code=400, detail=f"You never watch 5 videos yet. You watch {count}/5")
        reward = 20
        title = "Watch 5 Videos"
    elif task_key == "like_10":
        count = _get_like_count(db, current_user.id, today)
        if count < 10:
            raise HTTPException(status_code=400, detail=f"You never like 10 videos yet. You like {count}/10")
        reward = 15
        title = "Like 10 Videos"
    elif task_key == "daily_checkin":
        reward = 10
        title = "Daily Check-In"
    # ADDED: Claim logic for new tasks
    elif task_key == "post_1":
        count = _get_post_count(db, current_user.id, today)
        if count < 1:
            raise HTTPException(status_code=400, detail=f"You never post video today yet. You post {count}/1")
        reward = 50
        title = "Post 1 Video"
    elif task_key == "comment_3":
        count = _get_comment_count(db, current_user.id, today)
        if count < 3:
            raise HTTPException(status_code=400, detail=f"You never comment 3 times yet. You comment {count}/3")
        reward = 15
        title = "Comment on 3 Videos"
    elif task_key == "share_1":
        reward = 10
        title = "Share 1 Video"
    elif task_key == "follow_2":
        count = _get_follow_count(db, current_user.id, today)
        if count < 2:
            raise HTTPException(status_code=400, detail=f"You never follow 2 creators yet. You follow {count}/2")
        reward = 20
        title = "Follow 2 Creators"
    elif task_key == "invite_friend":
        raise HTTPException(status_code=400, detail="Invite Friend need invite tracking - coming in V2")
    else:
        raise HTTPException(status_code=400, detail="Unknown task")
    current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) + reward
    t = Transaction(**_tx_kwargs(user_id=current_user.id, type=f"task_{task_key}", amount=reward, description=f"Task: {title}", coins=reward, status="success"))
    db.add(t)
    db.commit()
    db.refresh(current_user)
    return {**_bal(current_user), "message": f"Claimed {reward} coins for {title}"}

# ============================================================
# ADDED: TOP UP - Only new code, nothing else changed
# Frontend calls: /topup-coins/init -> /topup-coins/verify
# ============================================================
@router.post("/topup-coins/init")
def topup_init(payload: TopUpInitIn, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    pkg = next((p for p in PACKAGES if p["id"] == payload.package_id), None)
    if not pkg:
        raise HTTPException(status_code=404, detail="Package not found")
    reference = f"VH-{current_user.id}-{uuid.uuid4().hex[:10]}"
    t = Transaction(**_tx_kwargs(user_id=current_user.id, type="topup_pending", amount=pkg["naira"], description=f"Top Up pending: {pkg['coins']} coins", reference=reference, status="pending", coins=pkg["coins"]))
    db.add(t)
    db.commit()
    # No Paystack key yet = Demo mode, frontend go call verify with demo=True
    if not PAYSTACK_SECRET:
        return {"ok": True, "reference": reference, "demo": True, "coins": pkg["coins"], "naira": pkg["naira"]}
    try:
        resp = requests.post(f"{PAYSTACK_BASE}/transaction/initialize", json={"email": current_user.email, "amount": pkg["naira"] * 100, "reference": reference}, headers={"Authorization": f"Bearer {PAYSTACK_SECRET}", "Content-Type": "application/json"}, timeout=15)
        data = resp.json()
    except Exception:
        raise HTTPException(status_code=502, detail="Paystack no respond. Try again.")
    if not data.get("status"):
        raise HTTPException(status_code=400, detail=data.get("message", "Paystack init failed"))
    return {"ok": True, "reference": reference, "auth_url": data["data"]["authorization_url"]}

@router.post("/topup-coins/verify")
def topup_verify(payload: TopUpVerifyIn, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Find pending by reference
    
        # DEMO MODE GUARD: Only kaleel_dev fit use free demo Top Up for testing
    if (not PAYSTACK_SECRET or payload.demo) and (current_user.username or "").lower() != "kaleel_dev":
        raise HTTPException(status_code=403, detail="Demo Top Up na for test account only. Real Top Up coming in V2.")
    
    tx = None
    try:
        tx = db.query(Transaction).filter(Transaction.user_id == current_user.id, Transaction.type == "topup_pending", Transaction.reference == payload.reference).first()
    except Exception:
        tx = None
    if not tx:
        # Already credited?
        try:
            done = db.query(Transaction).filter(Transaction.user_id == current_user.id, Transaction.type == "topup_coins", Transaction.reference == payload.reference).first()
            if done:
                return {"ok": True, "already": True, **_bal(current_user)}
        except Exception:
            pass
        raise HTTPException(status_code=404, detail="Transaction not found - maybe already credited?")
    if getattr(tx, "status", "pending") == "success":
        return {"ok": True, "already": True, **_bal(current_user)}
    coins = int(getattr(tx, "coins", 0) or 0)
    # If coins column no save, parse from description as fallback
    if not coins and tx.description and "coins" in tx.description:
        try:
            coins = int(''.join(filter(str.isdigit, tx.description.split(":")[1].split("coins")[0]))) if ":" in tx.description else 0
        except Exception:
            coins = 0
    if not PAYSTACK_SECRET or payload.demo:
        pass
    else:
        try:
            resp = requests.get(f"{PAYSTACK_BASE}/transaction/verify/{payload.reference}", headers={"Authorization": f"Bearer {PAYSTACK_SECRET}"}, timeout=15)
            data = resp.json()
        except Exception:
            raise HTTPException(status_code=502, detail="Paystack verify failed. Try again.")
        if not data.get("status") or data["data"].get("status") != "success":
            try:
                tx.status = "failed"
                db.add(tx)
                db.commit()
            except Exception:
                pass
            raise HTTPException(status_code=400, detail="Payment not successful")
    # Mark as success + add coins - same pattern as your claim_task (so e go save)
    try:
        tx.status = "success"
    except Exception:
        pass
    tx.type = "topup_coins"
    db.add(tx)
    current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) + coins
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return {**_bal(current_user), "coins_added": coins}

# @router.post("/buy-coins")
# def buy_coins(amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     if amount <= 0:
#         raise HTTPException(status_code=400, detail="Amount must be > 0")
#     current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) + amount
#     t = Transaction(**_tx_kwargs(user_id=current_user.id, type="buy_coins", amount=amount, description=f"Bought {amount} coins via Opay", coins=amount, status="success"))
#     db.add(t)
#     db.commit()
#     db.refresh(current_user)
#     return {**_bal(current_user), "message": f"Successfully bought {amount} coins"}
@router.post("/buy-coins")
def buy_coins(amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be > 0")
    # TEST MODE: Buy coins with test Naira balance - must have enough Naira first
    # This is why only kaleel_dev (with test ₦10,000) fit buy for now
    if (getattr(current_user, "naira_balance", 0) or 0) < amount:
        raise HTTPException(status_code=400, detail="Insufficient Naira balance")
    current_user.naira_balance = (getattr(current_user, "naira_balance", 0) or 0) - amount
    current_user.coins_balance = (getattr(current_user, "coins_balance", 0) or 0) + amount
    t = Transaction(**_tx_kwargs(user_id=current_user.id, type="buy_coins", amount=amount, description=f"Bought {amount} coins via Opay", coins=amount, status="success"))
    db.add(t)
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return {**_bal(current_user), "message": f"Successfully bought {amount} coins"}

@router.post("/cashout")
def cashout(amount: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    raise HTTPException(status_code=400, detail="Cashout unlocks in V2 - keep earning coins for now")

@router.get("/leaderboard")
def get_wallet_leaderboard(period: str = "daily", limit: int = 20, db: Session = Depends(get_db)):
    # READ REAL BALANCE FROM DB - DO NOT CALCULATE FROM VIEWS
    users = db.query(models.User).order_by(models.User.coins_balance.desc()).limit(limit).all()

    result = []
    for i, u in enumerate(users, start=1):
        views = int(u.total_views or 0)
        coins = int(u.coins_balance or 0)  # <-- THIS IS REAL BALANCE, LIKE WALLET
        percent = round((coins / 10000) * 100)
        if percent > 100:
            percent = 100

        raw = getattr(u, "avatar_url", "") or getattr(u, "profile_pic", "") or ""
        avatar = raw
        if avatar and not avatar.startswith("http") and not avatar.startswith("data:"):
            if not avatar.startswith("/"):
                avatar = "/" + avatar

        result.append({
            "rank": i,
            "name": u.username,
            "username": u.username,
            "views": f"{views} views",
            "views_num": views,
            "amount": f"{percent}%",
            "coins": coins,
            "coins_text": f"{coins:,} Coins",
            "usd_value": f"${coins / 1000:.2f} USD",
            "percent": f"{percent}%",
            "avatar": avatar,
            "icon": "🔥" if i <= 3 else "",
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
    t1 = Transaction(**_tx_kwargs(user_id=current_user.id, type="gift_sent", amount=-amount, description=f"Gift {amount} coins to {to_username}", coins=amount, status="success"))
    t2 = Transaction(**_tx_kwargs(user_id=to_user.id, type="gift_received", amount=receiver_amount, description=f"Gift from {current_user.username} - {receiver_amount}", coins=receiver_amount, status="success"))
    db.add_all([t1, t2])
    db.commit()
    db.refresh(current_user)
    return {
        "message": f"Gifted {amount} coins to {to_username}",
        "coins_left": getattr(current_user, "coins_balance", 0) or 0,
        "platform_fee": platform_fee,
        "receiver_got": receiver_amount
    }

@router.get("/balance")
def get_balance_alias(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return {**_bal(current_user), "balance": getattr(current_user, "naira_balance", 0) or 0}