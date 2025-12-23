from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    username = Column(String, unique=True)
    password_hash = Column(String)
    role = Column(String)  # admin / guest

class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True)
    message = Column(String, nullable=False)

    # NEW
    answer = Column(String, nullable=True)
    answered_at = Column(DateTime, nullable=True)

    status = Column(String, default="Pending")
    timestamp = Column(DateTime, default=datetime.utcnow)

    user_id = Column(Integer, nullable=True)
    session_id = Column(String, nullable=True)