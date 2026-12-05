
# from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Enum as SAEnum
# from sqlalchemy.orm import relationship
# from datetime import datetime
# import enum
# from app.database import Base

# class CategoryEnum(str, enum.Enum):
#     comedy = "comedy"
#     dance = "dance"
#     music = "music"
#     education = "education"
#     sports = "sports"
#     other = "other"

# class User(Base):
#     __tablename__ = "users"
#     id = Column(Integer, primary_key=True, index=True)
#     username = Column(String(50), unique=True, index=True)
#     email = Column(String(100), unique=True, index=True)
#     password_hash = Column(String(255))
#     bio = Column(Text, default="")
#     avatar_url = Column(String(500), default="")
#     is_admin = Column(Boolean, default=False)
#     is_pro = Column(Boolean, default=False)
#     created_at = Column(DateTime, default=datetime.utcnow)   
#     coins_balance = Column(Integer, default=0, nullable=False)
#     total_views = Column(Integer, default=0, nullable=False)
#     total_earnings = Column(Integer, default=0, nullable=False)
#     naira_balance = Column(Integer, default=0, nullable=False)
    
#     videos = relationship("Video", back_populates="owner")

# class Video(Base):
#     __tablename__ = "videos"
#     id = Column(Integer, primary_key=True, index=True)
#     title = Column(String(200))
#     description = Column(Text, default="")
#     category = Column(SAEnum(CategoryEnum), default=CategoryEnum.other)
#     video_url = Column(String(500))
#     sound_name = Column(String(200), default="Original sound")
#     sound_url = Column(String(500), default="")
#     owner_id = Column(Integer, ForeignKey("users.id"))
#     view_count = Column(Integer, default=0)
#     like_count = Column(Integer, default=0)
#     comment_count = Column(Integer, default=0)
#     is_promoted = Column(Integer, default=0)
#     is_approved = Column(Boolean, default=False)
#     status = Column(String(20), default="pending")
#     created_at = Column(DateTime, default=datetime.utcnow)
#     promoted_budget = Column(Integer, default=0)
#     promotion_goal = Column(String(100), default="views")
#     owner = relationship("User", back_populates="videos")

# class Like(Base):
#     __tablename__ = "likes"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Comment(Base):
#     __tablename__ = "comments"
#     id = Column(Integer, primary_key=True)
#     text = Column(Text)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Follow(Base):
#     __tablename__ = "follows"
#     id = Column(Integer, primary_key=True)
#     follower_id = Column(Integer, ForeignKey("users.id"))
#     following_id = Column(Integer, ForeignKey("users.id"))
    
# class VideoView(Base):
#     __tablename__ = "video_views"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Transaction(Base):
#     __tablename__= "transactions"
#     id = Column(Integer, primary_key=True, index=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     type = Column(String, default="task_claim")
#     amount = Column(Integer, default=0)
#     description = Column(String, default="")
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Promotion(Base):
#     __tablename__ = "promotions"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id"))
#     amount = Column(Integer, default=0)
#     budget = Column(Integer, default=0)
#     goal = Column(String(100), default="views")
#     views = Column(Integer, default=0)
#     status = Column(String(20), default="active")
#     created_at = Column(DateTime, default=datetime.utcnow)

# # ✅ NEW - ADDED ONLY, NOTHING OLD TOUCHED
# # This is what makes Messages page work
# class Message(Base):
#     __tablename__ = "messages"
#     id = Column(Integer, primary_key=True, index=True)
#     sender_id = Column(Integer, ForeignKey("users.id"), index=True)
#     receiver_id = Column(Integer, ForeignKey("users.id"), index=True)
#     content = Column(Text, nullable=False)
#     is_read = Column(Boolean, default=False)
#     created_at = Column(DateTime, default=datetime.utcnow)

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Enum as SAEnum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from app.database import Base

class CategoryEnum(str, enum.Enum):
    comedy = "comedy"
    dance = "dance"
    music = "music"
    education = "education"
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
    
class VideoView(Base):
    __tablename__ = "video_views"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
    created_at = Column(DateTime, default=datetime.utcnow)

class Transaction(Base):
    __tablename__= "transactions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    type = Column(String, default="task_claim")
    amount = Column(Integer, default=0)
    description = Column(String, default="")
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

# ✅ NEW - ADDED ONLY, NOTHING OLD TOUCHED
# This is what makes Messages page work




class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), index=True)
    receiver_id = Column(Integer, ForeignKey("users.id"), index=True)
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

# from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Enum as SAEnum
# from sqlalchemy.orm import relationship
# from datetime import datetime
# import enum
# from app.database import Base

# class CategoryEnum(str, enum.Enum):
#     comedy = "comedy"
#     dance = "dance"
#     music = "music"
#     education = "education"
#     sports = "sports"
#     other = "other"

# class User(Base):
#     __tablename__ = "users"
#     id = Column(Integer, primary_key=True, index=True)
#     username = Column(String(50), unique=True, index=True)
#     email = Column(String(100), unique=True, index=True)
#     password_hash = Column(String(255))
#     bio = Column(Text, default="")
#     avatar_url = Column(String(500), default="")
#     is_admin = Column(Boolean, default=False)
#     is_pro = Column(Boolean, default=False)
#     created_at = Column(DateTime, default=datetime.utcnow)   
#     coins_balance = Column(Integer, default=0, nullable=False)
#     total_views = Column(Integer, default=0, nullable=False)
#     total_earnings = Column(Integer, default=0, nullable=False)
#     naira_balance = Column(Integer, default=0, nullable=False)
    
#     videos = relationship("Video", back_populates="owner")

# class Video(Base):
#     __tablename__ = "videos"
#     id = Column(Integer, primary_key=True, index=True)
#     title = Column(String(200))
#     description = Column(Text, default="")
#     category = Column(SAEnum(CategoryEnum), default=CategoryEnum.other)
#     video_url = Column(String(500))
#     sound_name = Column(String(200), default="Original sound")
#     sound_url = Column(String(500), default="")
#     owner_id = Column(Integer, ForeignKey("users.id"))
#     view_count = Column(Integer, default=0)
#     like_count = Column(Integer, default=0)
#     comment_count = Column(Integer, default=0)
#     is_promoted = Column(Integer, default=0)
#     is_approved = Column(Boolean, default=False)
#     status = Column(String(20), default="pending")
#     created_at = Column(DateTime, default=datetime.utcnow)
#     # ✅ NEW - for Promote/Admin to match
#     promoted_budget = Column(Integer, default=0)
#     promotion_goal = Column(String(100), default="views")
#     owner = relationship("User", back_populates="videos")

# class Like(Base):
#     __tablename__ = "likes"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Comment(Base):
#     __tablename__ = "comments"
#     id = Column(Integer, primary_key=True)
#     text = Column(Text)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Follow(Base):
#     __tablename__ = "follows"
#     id = Column(Integer, primary_key=True)
#     follower_id = Column(Integer, ForeignKey("users.id"))
#     following_id = Column(Integer, ForeignKey("users.id"))
    
# class VideoView(Base):
#     __tablename__ = "video_views"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Transaction(Base):
#     __tablename__= "transactions"
#     id = Column(Integer, primary_key=True, index=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     type = Column(String, default="task_claim")
#     amount = Column(Integer, default=0)
#     description = Column(String, default="")
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Promotion(Base):
#     __tablename__ = "promotions"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id"))
#     amount = Column(Integer, default=0)
#     # ✅ NEW - these 3 make Promote + Admin work
#     budget = Column(Integer, default=0)
#     goal = Column(String(100), default="views")
#     views = Column(Integer, default=0)
#     status = Column(String(20), default="active")  # active / approved / rejected
#     created_at = Column(DateTime, default=datetime.utcnow)


# from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Enum as SAEnum
# from sqlalchemy.orm import relationship
# from datetime import datetime
# import enum
# from app.database import Base

# class CategoryEnum(str, enum.Enum):
#     comedy = "comedy"
#     dance = "dance"
#     music = "music"
#     education = "education"
#     sports = "sports"
#     other = "other"

# class User(Base):
#     __tablename__ = "users"
#     id = Column(Integer, primary_key=True, index=True)
#     username = Column(String(50), unique=True, index=True)
#     email = Column(String(100), unique=True, index=True)
#     password_hash = Column(String(255))
#     bio = Column(Text, default="")
#     avatar_url = Column(String(500), default="")
#     is_admin = Column(Boolean, default=False)
#     is_pro = Column(Boolean, default=False)
#     created_at = Column(DateTime, default=datetime.utcnow)   
#     coins_balance = Column(Integer, default=0, nullable=False)
#     total_views = Column(Integer, default=0, nullable=False)
#     total_earnings = Column(Integer, default=0, nullable=False)
#     naira_balance = Column(Integer, default=0, nullable=False)
    
#     videos = relationship("Video", back_populates="owner")

# class Video(Base):
#     __tablename__ = "videos"
#     id = Column(Integer, primary_key=True, index=True)
#     title = Column(String(200))
#     description = Column(Text, default="")
#     category = Column(SAEnum(CategoryEnum), default=CategoryEnum.other)
#     video_url = Column(String(500))
#     sound_name = Column(String(200), default="Original sound")
#     sound_url = Column(String(500), default="")
#     owner_id = Column(Integer, ForeignKey("users.id"))
#     view_count = Column(Integer, default=0)
#     like_count = Column(Integer, default=0)
#     comment_count = Column(Integer, default=0)
#     is_promoted = Column(Integer, default=0)
#     is_approved = Column(Boolean, default=False)
#     status = Column(String(20), default="pending")
#     created_at = Column(DateTime, default=datetime.utcnow)
#     owner = relationship("User", back_populates="videos")

# class Like(Base):
#     __tablename__ = "likes"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Comment(Base):
#     __tablename__ = "comments"
#     id = Column(Integer, primary_key=True)
#     text = Column(Text)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Follow(Base):
#     __tablename__ = "follows"
#     id = Column(Integer, primary_key=True)
#     follower_id = Column(Integer, ForeignKey("users.id"))
#     following_id = Column(Integer, ForeignKey("users.id"))
    
# # VideoView - for Watch 5 Videos task verification
# class VideoView(Base):
#     __tablename__ = "video_views"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# # Transaction
# from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
# from datetime import datetime

# class Transaction(Base):
#     __tablename__= "transactions"

#     id = Column(Integer, primary_key=True, index=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     type = Column(String, default="task_claim")
#     amount = Column(Integer, default=0)
#     description = Column(String, default="")
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Promotion(Base):
#     __tablename__ = "promotions"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id"))
#     amount = Column(Integer, default=0)
#     created_at = Column(DateTime, default=datetime.utcnow)



# from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Enum as SAEnum
# from sqlalchemy.orm import relationship
# from datetime import datetime
# import enum
# from app.database import Base

# class CategoryEnum(str, enum.Enum):
#     comedy = "comedy"
#     dance = "dance"
#     music = "music"
#     education = "education"
#     sports = "sports"
#     other = "other"

# class User(Base):
#     __tablename__ = "users"
#     id = Column(Integer, primary_key=True, index=True)
#     username = Column(String(50), unique=True, index=True)
#     email = Column(String(100), unique=True, index=True)
#     password_hash = Column(String(255))
#     bio = Column(Text, default="")
#     avatar_url = Column(String(500), default="")
#     is_admin = Column(Boolean, default=False)
#     is_pro = Column(Boolean, default=False)
#     created_at = Column(DateTime, default=datetime.utcnow)   
#     # coins_balance = Column(Integer, default=0, nullable=False)
#     # total_views = Column(Integer, default=0, nullable=False)
#     # total_earnings = Column(Integer, default=0, nullable=False)
#     # naira_balance = Column(Integer, default=0, nullable=False)
    
#     videos = relationship("Video", back_populates="owner")

# class Video(Base):
#     __tablename__ = "videos"
#     id = Column(Integer, primary_key=True, index=True)
#     title = Column(String(200))
#     description = Column(Text, default="")
#     category = Column(SAEnum(CategoryEnum), default=CategoryEnum.other)
#     video_url = Column(String(500))
#     sound_name = Column(String(200), default="Original sound")
#     sound_url = Column(String(500), default="")
#     owner_id = Column(Integer, ForeignKey("users.id"))
#     view_count = Column(Integer, default=0)
#     like_count = Column(Integer, default=0)
#     comment_count = Column(Integer, default=0)
#     is_promoted = Column(Integer, default=0)
#     is_approved = Column(Boolean, default=False)
#     status = Column(String(20), default="pending")
#     created_at = Column(DateTime, default=datetime.utcnow)
#     owner = relationship("User", back_populates="videos")

# class Like(Base):
#     __tablename__ = "likes"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))

# class Comment(Base):
#     __tablename__ = "comments"
#     id = Column(Integer, primary_key=True)
#     text = Column(Text)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id", ondelete="CASCADE"))
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Follow(Base):
#     __tablename__ = "follows"
#     id = Column(Integer, primary_key=True)
#     follower_id = Column(Integer, ForeignKey("users.id"))
#     following_id = Column(Integer, ForeignKey("users.id"))
    
    
#     # Transaction


# from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
# from datetime import datetime

# class Transaction(Base):
#     __tablename__= "transactions"

#     id = Column(Integer, primary_key=True, index=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     type = Column(String, default="task_claim")
#     amount = Column(Integer, default=0)
#     description = Column(String, default="")
#     created_at = Column(DateTime, default=datetime.utcnow)

# class Promotion(Base):
#     __tablename__ = "promotions"
#     id = Column(Integer, primary_key=True)
#     user_id = Column(Integer, ForeignKey("users.id"))
#     video_id = Column(Integer, ForeignKey("videos.id"))
#     amount = Column(Integer, default=0)
#     created_at = Column(DateTime, default=datetime.utcnow)


