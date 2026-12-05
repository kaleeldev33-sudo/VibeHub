from app.database import SessionLocal
from app.models import User
from passlib.context import CryptContext

pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
db = SessionLocal()

db.query(User).delete()

user = User(
    username="kaleel_dev",
    email="Kaleel@gmail.com",
    password_hash=pwd.hash("12345"),
    bio="CEO of Vibehub",
    is_admin=True,
    is_pro=True
    
)
db.add(user)
db.commit()
db.refresh(user)

print(f" CREATED:{user.username} | ID: {user.id}  | Admin")
print("Username: Klaeel_dev")
print("Password: 123456")
print("Now visit: http://127.0.0.1:800/make-me-admin/Kaleel_dev")
db.close()