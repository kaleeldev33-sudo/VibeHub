from pydantic import BaseModel, EmailStr
from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any

class CategoryEnum(str, Enum):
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

# USER
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    email: Optional[EmailStr] = None
    # --- ADDED: DP + FOLLOW - THIS FIXES DP + FOLLOW NOT SAVING FOR FRONTEND ---
    bio: Optional[str] = ""
    avatar_url: Optional[str] = ""
    profile_pic: Optional[str] = ""
    followers_count: Optional[int] = 0
    following_count: Optional[int] = 0
    is_following: Optional[bool] = False
    is_verified: Optional[bool] = True
    total_likes: Optional[int] = 0
    class Config:
        from_attributes = True

# For /users/me and /users/{username} - same as UserOut
UserResponse = UserOut

# TOKEN
class Token(BaseModel):
    access_token: str
    token_type: str

# VIDEO
class VideoCreate(BaseModel):
    title: str
    description: Optional[str] = None
    category: CategoryEnum = CategoryEnum.general
    sound_name: Optional[str] = "Original sound"
    sound_url: Optional[str] = ""

class VideoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[CategoryEnum] = None
    sound_name: Optional[str] = None
    sound_url: Optional[str] = None

class VideoOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    video_url: str
    thumbnail_url: Optional[str] = None
    thumbnail: Optional[str] = None
    category: str
    owner_id: int
    created_at: datetime
    like_count: int = 0
    sound_name: Optional[str] = None
    sound_url: Optional[str] = None
    view_count: int = 0
    is_promoted: int = 0
    comment_count: Optional[int] = 0
    save_count: Optional[int] = 0
    saves: Optional[int] = 0
    shares: Optional[int] = 0
    owner_username: Optional[str] = None
    avatar_url: Optional[str] = ""
    owner_avatar_url: Optional[str] = ""
    owner_avatar: Optional[str] = ""
    profile_pic: Optional[str] = ""
    # NO owner field here - deleted
    is_saved: Optional[bool] = False
    is_liked: Optional[bool] = False

    class Config:
        from_attributes = True
# COMMENT
class CommentCreate(BaseModel):
    text: str

class CommentOut(BaseModel):
    id: int
    text: str
    user_id: int
    video_id: int
    created_at: datetime
    username: Optional[str] = None
    avatar_url: Optional[str] = ""
    class Config:
        from_attributes = True

# LIKE
class LikeOut(BaseModel):
    id: int
    user_id: int
    video_id: int
    created_at: datetime
    class Config:
        from_attributes = True

# FOLLOW - for Follow response
class FollowOut(BaseModel):
    ok: bool = True
    is_following: bool = False
    followers_count: int = 0
    message: Optional[str] = None



# LEADERBOARD
class LeaderboardOut(BaseModel):
    rank: int
    user_id: int
    username: str
    avatar_url: Optional[str] = ""
    profile_pic: Optional[str] = ""
    coins: int = 0
    total_views: int = 0
    total_likes: int = 0
    videos_count: int = 0
    is_verified: bool = True
    class Config:
        from_attributes = True

# PROMOTION
class PromotionCreate(BaseModel):
    video_id: int
    budget: int  # in Naira, e.g. 5000
    goal: str = "views"  # views / followers / likes

class PromotionOut(BaseModel):
    id: int
    user_id: int
    video_id: int
    amount: int
    budget: int
    goal: str
    views: int
    status: str
    created_at: datetime
    class Config:
        from_attributes = True
