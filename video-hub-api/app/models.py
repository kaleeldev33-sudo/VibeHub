
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Float, Enum as SAEnum, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, timedelta
import enum
from app.database import Base

class CategoryEnum(str, enum.Enum):
    comedy = "comedy"
    dance = "dance"
    motivational = "motivational"
    gist = "gist"
    tech = "tech"
    series = "series"
    education = "education"
    music = "music"
    gaming = "gaming"
    general = "general"
    sports = "sports"
    other = "other"
    
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True)
    email = Column(String(100), unique=True, index=True)
    password_hash = Column(String(255))
    bio = Column(Text, default="")
    avatar_url = Column(String(500), default="")
    # --- ADDED: DP + FOLLOW COUNTS - THIS FIXES DP + FOLLOW ---
    profile_pic = Column(String(500), default="")
    followers_count = Column(Integer, default=0)
    following_count = Column(Integer, default=0)
    is_verified = Column(Boolean, default=True)
    total_likes = Column(Integer, default=0)
    is_admin = Column(Boolean, default=False)
    is_pro = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    coins_balance = Column(Integer, default=0, nullable=False)
    total_views = Column(Integer, default=0, nullable=False)
    total_earnings = Column(Integer, default=0, nullable=False)
    naira_balance = Column(Integer, default=0, nullable=False)

    videos = relationship("Video", back_populates="owner")

class Video(Base):
    __tablename__ = "videos"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200))
    description = Column(Text, default="")
    category = Column(SAEnum(CategoryEnum), default=CategoryEnum.other)
    video_url = Column(String(500))
    sound_name = Column(String(200), default="Original sound")
    sound_url = Column(String(500), default="")
    owner_id = Column(Integer, ForeignKey("users.id"))
    view_count = Column(Integer, default=0)
    like_count = Column(Integer, default=0)
    comment_count = Column(Integer, default=0)
    # --- ADDED: for Save count ---
    save_count = Column(Integer, default=0)
    saves = Column(Integer, default=0)
    shares = Column(Integer, default=0)
    is_promoted = Column(Integer, default=0)
    is_approved = Column(Boolean, default=False)
    status = Column(String(20), default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)
    promoted_budget = Column(Integer, default=0)
    promotion_goal = Column(String(100), default="views")
    owner = relationship("User", back_populates="videos")

class Like(Base):
    __tablename__ = "likes"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (UniqueConstraint("user_id", "video_id", name="uq_like_user_video"),)

class Comment(Base):
    __tablename__ = "comments"
    id = Column(Integer, primary_key=True)
    text = Column(Text)
    user_id = Column(Integer, ForeignKey("users.id"))
    video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
    created_at = Column(DateTime, default=datetime.utcnow)

class Follow(Base):
    __tablename__ = "follows"
    id = Column(Integer, primary_key=True)
    follower_id = Column(Integer, ForeignKey("users.id"))
    following_id = Column(Integer, ForeignKey("users.id"))
    # --- ADDED ---
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (UniqueConstraint("follower_id", "following_id", name="uq_follow_pair"),)

# --- ADDED: SAVED / BOOKMARK - THIS FIXES SAVED TAB RETURNING [] ---
class Saved(Base):
    __tablename__ = "saved_videos"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
    created_at = Column(DateTime, default=datetime.utcnow)
    __table_args__ = (UniqueConstraint("user_id", "video_id", name="uq_saved_user_video"),)

# Alias so main.py fit find am with any name
Save = Saved
Bookmark = Saved

class VideoView(Base):
    __tablename__ = "video_views"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
    created_at = Column(DateTime, default=datetime.utcnow)

class Transaction(Base):
    __tablename__ = "transactions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(String(50), nullable=False)
    amount = Column(Float, default=0)
    coins = Column(Integer, default=0)
    description = Column(String(255), default="")
    reference = Column(String(100), unique=True, nullable=True, index=True)
    status = Column(String(20), default="success")
    created_at = Column(DateTime, default=datetime.utcnow)

class Promotion(Base):
    __tablename__ = "promotions"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    video_id = Column(Integer, ForeignKey("videos.id"))
    amount = Column(Integer, default=0)
    budget = Column(Integer, default=0)
    goal = Column(String(100), default="views")
    views = Column(Integer, default=0)
    status = Column(String(20), default="active")
    created_at = Column(DateTime, default=datetime.utcnow)

class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), index=True)
    receiver_id = Column(Integer, ForeignKey("users.id"), index=True)
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class Story(Base):
    __tablename__ = "stories"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    username = Column(String(100), nullable=True)
    media_url = Column(String(500), nullable=True)
    media_type = Column(String(20), default="image")
    caption = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime, default=lambda: datetime.utcnow() + timedelta(hours=24))
    views_count = Column(Integer, default=0)