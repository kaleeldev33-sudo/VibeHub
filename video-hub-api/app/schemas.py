
from pydantic import BaseModel, EmailStr
from datetime import datetime
from enum import Enum
from typing import Optional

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

# USER
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    email: EmailStr
    class Config:
        from_attributes = True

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
    category: str
    owner_id: int
    created_at: datetime
    like_count: int = 0
    sound_name: Optional[str] = None
    sound_url: Optional[str] = None
    view_count: int = 0
    is_promoted: int = 0
    # Add owner username for frontend
    owner_username: Optional[str] = None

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








# from pydantic import BaseModel, EmailStr
# from datetime import datetime
# from enum import Enum
# from typing import Optional

# # Make it match models.py + frontend — small letters = no bug
# class CategoryEnum(str, Enum):
#     comedy = "comedy"
#     dance = "dance"
#     motivational = "motivational"
#     gist = "gist"
#     tech = "tech"
#     series = "series"
#     education = "education"
#     music = "music"
#     gaming = "gaming"
#     general = "general"

# # USER
# class UserCreate(BaseModel):
#     username: str
#     email: EmailStr
#     password: str

# class UserOut(BaseModel):
#     id: int
#     username: str
#     email: EmailStr
#     class Config:
#         from_attributes = True

# # TOKEN — needed for login
# class Token(BaseModel):
#     access_token: str
#     token_type: str

# # VIDEO
# class VideoCreate(BaseModel):
#     title: str
#     description: Optional[str] = None
#     category: CategoryEnum = CategoryEnum.general

# class VideoUpdate(BaseModel):
#     title: Optional[str] = None
#     description: Optional[str] = None
#     category: Optional[CategoryEnum] = None

# class VideoOut(BaseModel):
#     id: int
#     title: str
#     description: Optional[str] = None
#     video_url: str
#     thumbnail_url: Optional[str] = None
#     category: str
#     owner_id: int
#     created_at: datetime
#     like_count: int = 0

#     class Config:
#         from_attributes = True

# # COMMENT
# class CommentCreate(BaseModel):
#     text: str

# class CommentOut(BaseModel):
#     id: int
#     text: str
#     user_id: int
#     video_id: int
#     created_at: datetime

#     class Config:
#         from_attributes = True

# # LIKE
# class LikeOut(BaseModel):
#     id: int
#     user_id: int
#     video_id: int
#     created_at: datetime
#     class Config:
#         from_attributes = True
        
        
        
# from pydantic import BaseModel, EmailStr
# from datetime import datetime
# from enum import Enum
# from typing import Optional

# class CategoryEnum(str, Enum):
#     Comedy = "Comedy"
#     Dance = "Dance"
#     Motivational = "Motivational"
#     Gist = "Gist"
#     Tech = "Tech"
#     series = "series"

# # USER SCHEMAS
# class UserCreate(BaseModel):
#     username: str
#     email: EmailStr
#     password: str

# class UserOut(BaseModel):
#     id: int
#     username: str
#     email: EmailStr
#     class Config:
#         from_attributes = True

# # VIDEO SCHEMAS
# class VideoCreate(BaseModel):
#     title: str
#     description: str
#     category: CategoryEnum
#     video_url: str
#     thumbnail_url: Optional[str] = None
#     owner_id: int
    
# class VideoOut(BaseModel):
#     id: int
#     title: str
#     description: str
#     video_url: str
#     thumbnail_url: Optional[str] = None
#     category: str
#     owner_id: int
#     created_at: datetime
#     like_count: int  # <-- FIXED
    
#     class Config:
#         from_attributes = True
        
# # COMMENT SCHEMAS
# class CommentCreate(BaseModel):
#     text: str
    

# class CommentOut(BaseModel):
#     id: int
#     text: str
#     user_id: int
#     video_id: int
#     created_at: datetime
    
#     class Config:
#         from_attributes = True
#         json_encoders = {datetime: lambda v: v.isoformat()}

# # LIKE SCHEMA
# class LikeOut(BaseModel):
#     id: int
#     user_id: int
#     video_id: int
#     created_at: datetime
#     class Config:
#         from_attributes = True
        
# class VideoUpdate(BaseModel):
#             title: str
#             description: str
#             category: str






