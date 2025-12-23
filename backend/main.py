from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Depends
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from datetime import timedelta
import uuid
import asyncio

from database import SessionLocal, engine
from models import Base, User, Question
from auth import hash_password, verify_password

from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

# -----------------------------
# APP INIT
# -----------------------------
app = FastAPI(title="Real-Time Q&A Dashboard")

Base.metadata.create_all(bind=engine)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
# -----------------------------
# DB DEPENDENCY
# -----------------------------
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# -----------------------------
# WEBSOCKET MANAGER
# -----------------------------
connections: List[WebSocket] = []

async def broadcast(message: dict):
    for ws in connections:
        try:
            await ws.send_json(message)
        except:
            pass

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    connections.append(ws)
    try:
        while True:
            await ws.receive_text()
    except WebSocketDisconnect:
        connections.remove(ws)

# -----------------------------
# SCHEMAS
# -----------------------------
class RegisterSchema(BaseModel):
    username: str
    password: str
    role: str  # admin / guest

class LoginSchema(BaseModel):
    username: str
    password: str

class QuestionCreate(BaseModel):
    message: str
    escalated: bool = False
    user_id: int | None = None
    session_id: str | None = None

class AnswerCreate(BaseModel):
    answer: str


# -----------------------------
# AUTH APIs
# -----------------------------
@app.post("/register")
def register(user: RegisterSchema, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == user.username).first():
        raise HTTPException(status_code=400, detail="Username already exists")

    db_user = User(
        username=user.username,
        password_hash=hash_password(user.password),
        role=user.role
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return {
        "message": "User registered successfully",
        "user_id": db_user.id,
        "role": db_user.role
    }

@app.post("/login")
def login(data: LoginSchema, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == data.username).first()

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    return {
        "user_id": user.id,
        "role": user.role
    }

# -----------------------------
# QUESTION APIs
# -----------------------------

def auto_escalate_questions(db: Session):
    now = datetime.utcnow()
    pending_questions = db.query(Question).filter(
        Question.status == "Pending"
    ).all()

    for q in pending_questions:
        if now - q.timestamp >= timedelta(minutes=5):
            q.status = "Escalated"

    db.commit()


@app.post("/questions")
async def submit_question(q: QuestionCreate, db: Session = Depends(get_db)):
    if not q.message.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    question = Question(
        message=q.message,
        status="Escalated" if q.escalated else "Pending",
        timestamp=datetime.utcnow(),
        user_id=q.user_id,
        session_id=q.session_id or str(uuid.uuid4())
    )

    db.add(question)
    db.commit()
    db.refresh(question)

    await broadcast({
        "event": "new_question",
        "id": question.id,
        "message": question.message,
        "status": question.status,
        "timestamp": question.timestamp.isoformat()
    })

    return question

@app.get("/questions")
def get_questions(db: Session = Depends(get_db)):
    auto_escalate_questions(db)

    return db.query(Question).order_by(
        Question.status.desc(),
        Question.timestamp.desc()
    ).all()

@app.post("/questions/{qid}/answer")
async def mark_answered(
    qid: int,
    role: str,
    db: Session = Depends(get_db)
):
    if role != "admin":
        raise HTTPException(status_code=403, detail="Admins only")

    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    question.status = "Answered"
    db.commit()

    await broadcast({
        "event": "answered",
        "id": question.id,
        "status": "Answered"
    })

    return {"message": "Question marked as answered"}

@app.post("/questions/{qid}/add-answer")
async def add_answer(
    qid: int,
    data: AnswerCreate,
    db: Session = Depends(get_db)
):
    question = db.query(Question).filter(Question.id == qid).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    if not data.answer.strip():
        raise HTTPException(status_code=400, detail="Answer cannot be empty")

    question.answer = data.answer
    question.answered_at = datetime.utcnow()

    db.commit()

    await broadcast({
        "event": "answer_added",
        "id": question.id,
        "answer": question.answer
    })

    return {"message": "Answer added successfully"}


# -----------------------------
# TESTING / DEBUG ENDPOINTS
# -----------------------------
@app.get("/test/users")
def test_users(db: Session = Depends(get_db)):
    return db.query(User).all()

@app.get("/test/questions")
def test_questions(db: Session = Depends(get_db)):
    return db.query(Question).all()

@app.get("/health")
def health_check():
    return {"status": "ok"}
