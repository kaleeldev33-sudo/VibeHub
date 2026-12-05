
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from pydantic import BaseModel
from app.database import get_db
from app.models import Message, User
from app.routers.auth import get_current_user

router = APIRouter(prefix="/messages", tags=["messages"])

class SendMessageIn(BaseModel):
    receiver_id: int
    content: str

@router.get("/conversations")
def get_conversations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    msgs = db.query(Message).filter(
        or_(Message.sender_id == current_user.id, Message.receiver_id == current_user.id)
    ).order_by(Message.created_at.desc()).all()

    seen = {}
    for m in msgs:
        other_id = m.receiver_id if m.sender_id == current_user.id else m.sender_id
        if other_id not in seen:
            other = db.query(User).filter(User.id == other_id).first()
            unread = db.query(Message).filter(
                and_(Message.sender_id == other_id, Message.receiver_id == current_user.id, Message.is_read == False)
            ).count()
            seen[other_id] = {
                "id": other_id,
                "other_user_id": other_id,
                "username": other.username if other else "user",
                "name": other.username if other else "user",
                "avatar": other.avatar_url if other else "",
                "last_message": m.content,
                "last_message_at": m.created_at.isoformat() if m.created_at else None,
                "unread_count": unread,
            }
    return sorted(seen.values(), key=lambda x: x["last_message_at"] or "", reverse=True)

# NEW - MUST BE BEFORE /{other_user_id} - IF YOU PUT AM AFTER, E GO BREAK
@router.get("/users/all")
def get_all_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    users = db.query(User).filter(User.id != current_user.id).all()
    return [
        {
            "id": u.id,
            "other_user_id": u.id,
            "username": u.username,
            "name": u.username,
            "avatar": u.avatar_url or f"https://i.pravatar.cc/100?u={u.id}",
        } for u in users
    ]

@router.get("/{other_user_id}")
def get_chat(other_user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    msgs = db.query(Message).filter(
        or_(
            and_(Message.sender_id == current_user.id, Message.receiver_id == other_user_id),
            and_(Message.sender_id == other_user_id, Message.receiver_id == current_user.id),
        )
    ).order_by(Message.created_at.asc()).all()
    return [
        {
            "id": m.id,
            "sender_id": m.sender_id,
            "receiver_id": m.receiver_id,
            "content": m.content,
            "is_read": m.is_read,
            "created_at": m.created_at.isoformat() if m.created_at else None,
            "is_mine": m.sender_id == current_user.id,
        } for m in msgs
    ]

@router.post("/send")
def send_message(data: SendMessageIn, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if data.receiver_id == current_user.id:
        raise HTTPException(400, "Cannot message yourself")
    if not data.content.strip():
        raise HTTPException(400, "Message is empty")
    msg = Message(sender_id=current_user.id, receiver_id=data.receiver_id, content=data.content.strip(), is_read=False)
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {"id": msg.id, "content": msg.content, "created_at": msg.created_at.isoformat()}

@router.post("/conversations/{other_user_id}/read")
def mark_read(other_user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db.query(Message).filter(
        and_(Message.sender_id == other_user_id, Message.receiver_id == current_user.id, Message.is_read == False)
    ).update({"is_read": True})
    db.commit()
    return {"ok": True}





# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session
# from sqlalchemy import or_, and_
# from pydantic import BaseModel
# from app.database import get_db
# from app.models import Message, User
# from app.routers.auth import get_current_user  # <-- change this to your real auth import

# router = APIRouter(prefix="/messages", tags=["messages"])

# class SendMessageIn(BaseModel):
#     receiver_id: int
#     content: str

# @router.get("/conversations")
# def get_conversations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     msgs = db.query(Message).filter(
#         or_(Message.sender_id == current_user.id, Message.receiver_id == current_user.id)
#     ).order_by(Message.created_at.desc()).all()

#     seen = {}
#     for m in msgs:
#         other_id = m.receiver_id if m.sender_id == current_user.id else m.sender_id
#         if other_id not in seen:
#             other = db.query(User).filter(User.id == other_id).first()
#             unread = db.query(Message).filter(
#                 and_(Message.sender_id == other_id, Message.receiver_id == current_user.id, Message.is_read == False)
#             ).count()
#             seen[other_id] = {
#                 "id": other_id,
#                 "other_user_id": other_id,
#                 "username": other.username if other else "user",
#                 "name": other.username if other else "user",
#                 "avatar": other.avatar_url if other else "",
#                 "last_message": m.content,
#                 "last_message_at": m.created_at.isoformat() if m.created_at else None,
#                 "unread_count": unread,
#             }
#     return sorted(seen.values(), key=lambda x: x["last_message_at"] or "", reverse=True)

# @router.get("/{other_user_id}")
# def get_chat(other_user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     msgs = db.query(Message).filter(
#         or_(
#             and_(Message.sender_id == current_user.id, Message.receiver_id == other_user_id),
#             and_(Message.sender_id == other_user_id, Message.receiver_id == current_user.id),
#         )
#     ).order_by(Message.created_at.asc()).all()
#     return [
#         {
#             "id": m.id,
#             "sender_id": m.sender_id,
#             "receiver_id": m.receiver_id,
#             "content": m.content,
#             "is_read": m.is_read,
#             "created_at": m.created_at.isoformat() if m.created_at else None,
#             "is_mine": m.sender_id == current_user.id,
#         } for m in msgs
#     ]

# @router.post("/send")
# def send_message(data: SendMessageIn, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     if data.receiver_id == current_user.id:
#         raise HTTPException(400, "Cannot message yourself")
#     if not data.content.strip():
#         raise HTTPException(400, "Message is empty")
#     msg = Message(sender_id=current_user.id, receiver_id=data.receiver_id, content=data.content.strip(), is_read=False)
#     db.add(msg)
#     db.commit()
#     db.refresh(msg)
#     return {"id": msg.id, "content": msg.content, "created_at": msg.created_at.isoformat()}

# @router.post("/conversations/{other_user_id}/read")
# def mark_read(other_user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
#     db.query(Message).filter(
#         and_(Message.sender_id == other_user_id, Message.receiver_id == current_user.id, Message.is_read == False)
#     ).update({"is_read": True})
#     db.commit()
#     return {"ok": True}