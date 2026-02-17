from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Cookie, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx
import chromadb
from chromadb.config import Settings
from emergentintegrations.llm.chat import LlmChat, UserMessage
import base64
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
EMERGENT_AUTH_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"

chroma_client = chromadb.Client(Settings(anonymized_telemetry=False, allow_reset=True))

logger = logging.getLogger(__name__)

# ============= MODELS =============
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: str = "student"
    credits: int = 30
    created_at: str

class SessionRequest(BaseModel):
    session_id: str

class Course(BaseModel):
    course_id: str
    title: str
    description: str
    thumbnail: Optional[str] = None
    instructor_id: str
    instructor_name: str
    status: str = "draft"
    rating: float = 0.0
    students_count: int = 0
    duration: str = "0h"
    created_at: str

class Module(BaseModel):
    module_id: str
    course_id: str
    title: str
    order: int
    created_at: str

class Video(BaseModel):
    video_id: str
    module_id: str
    title: str
    video_url: Optional[str] = None
    transcript: Optional[str] = None
    duration: str = "0:00"
    order: int
    created_at: str

class Enrollment(BaseModel):
    enrollment_id: str
    user_id: str
    course_id: str
    progress: int = 0
    enrolled_at: str

class Transaction(BaseModel):
    transaction_id: str
    user_id: str
    amount: float
    credits: int
    status: str = "pending"
    payment_method: str
    created_at: str

class AIQuestion(BaseModel):
    video_id: str
    question: str

class CreateCourseRequest(BaseModel):
    title: str
    description: str
    thumbnail: Optional[str] = None

class CreateModuleRequest(BaseModel):
    course_id: str
    title: str
    order: int

class CreateVideoRequest(BaseModel):
    module_id: str
    title: str
    video_url: Optional[str] = None
    transcript: Optional[str] = None
    duration: str = "0:00"
    order: int

class UpdateCourseStatusRequest(BaseModel):
    status: str

class CreateCheckoutRequest(BaseModel):
    package_type: str

# ============= HELPER FUNCTIONS =============
async def get_current_user(request: Request) -> Optional[User]:
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        return None
    
    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session_doc:
        return None
    
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        return None
    
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        return None
    
    return User(**user_doc)

async def require_auth(request: Request) -> User:
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

async def require_role(request: Request, roles: List[str]) -> User:
    user = await require_auth(request)
    if user.role not in roles:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return user

def generate_embeddings(text: str):
    """Generate simple embeddings for text chunks"""
    return [hash(text) % 1000000 for _ in range(384)]

# ============= AUTH ROUTES =============
@api_router.post("/auth/session")
async def create_session(request: SessionRequest):
    async with httpx.AsyncClient() as client:
        response = await client.get(
            EMERGENT_AUTH_URL,
            headers={"X-Session-ID": request.session_id},
            timeout=10.0
        )
        if response.status_code != 200:
            raise HTTPException(status_code=400, detail="Invalid session")
        
        data = response.json()
    
    user_doc = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    
    if user_doc:
        user_id = user_doc["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "name": data["name"],
                "picture": data.get("picture")
            }}
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        new_user = {
            "user_id": user_id,
            "email": data["email"],
            "name": data["name"],
            "picture": data.get("picture"),
            "role": "student",
            "credits": 30,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(new_user)
    
    session_token = data["session_token"]
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    await db.user_sessions.delete_many({"user_id": user_id})
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    
    response = JSONResponse(content={"user": user_doc})
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    return response

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await require_auth(request)
    return user

@api_router.post("/auth/logout")
async def logout(request: Request):
    user = await get_current_user(request)
    if user:
        session_token = request.cookies.get("session_token")
        if session_token:
            await db.user_sessions.delete_one({"session_token": session_token})
    
    response = JSONResponse(content={"message": "Logged out"})
    response.delete_cookie("session_token", path="/")
    return response

# ============= COURSES ROUTES =============
@api_router.get("/courses", response_model=List[Course])
async def get_courses():
    courses = await db.courses.find({"status": "published"}, {"_id": 0}).to_list(1000)
    return courses

@api_router.get("/courses/{course_id}", response_model=Course)
async def get_course(course_id: str):
    course = await db.courses.find_one({"course_id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@api_router.post("/courses/{course_id}/enroll")
async def enroll_course(course_id: str, request: Request):
    user = await require_auth(request)
    
    course = await db.courses.find_one({"course_id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    existing = await db.enrollments.find_one({"user_id": user.user_id, "course_id": course_id}, {"_id": 0})
    if existing:
        return {"message": "Already enrolled", "enrollment": existing}
    
    enrollment = {
        "enrollment_id": f"enroll_{uuid.uuid4().hex[:12]}",
        "user_id": user.user_id,
        "course_id": course_id,
        "progress": 0,
        "enrolled_at": datetime.now(timezone.utc).isoformat()
    }
    await db.enrollments.insert_one(enrollment)
    
    await db.courses.update_one(
        {"course_id": course_id},
        {"$inc": {"students_count": 1}}
    )
    
    return {"message": "Enrolled successfully", "enrollment": enrollment}

@api_router.get("/courses/{course_id}/modules", response_model=List[Module])
async def get_course_modules(course_id: str):
    modules = await db.modules.find({"course_id": course_id}, {"_id": 0}).sort("order", 1).to_list(1000)
    return modules

@api_router.get("/modules/{module_id}/videos", response_model=List[Video])
async def get_module_videos(module_id: str):
    videos = await db.videos.find({"module_id": module_id}, {"_id": 0}).sort("order", 1).to_list(1000)
    return videos

# ============= STUDENT ROUTES =============
@api_router.get("/student/dashboard")
async def get_student_dashboard(request: Request):
    user = await require_role(request, ["student"])
    
    enrollments = await db.enrollments.find({"user_id": user.user_id}, {"_id": 0}).to_list(1000)
    
    enrolled_courses = []
    for enrollment in enrollments:
        course = await db.courses.find_one({"course_id": enrollment["course_id"]}, {"_id": 0})
        if course:
            enrolled_courses.append({**course, "progress": enrollment["progress"]})
    
    return {
        "credits": user.credits,
        "enrolled_courses": enrolled_courses,
        "enrollments_count": len(enrollments)
    }

# ============= INSTRUCTOR ROUTES =============
@api_router.get("/instructor/dashboard")
async def get_instructor_dashboard(request: Request):
    user = await require_role(request, ["instructor", "admin"])
    
    courses = await db.courses.find({"instructor_id": user.user_id}, {"_id": 0}).to_list(1000)
    
    total_students = sum(course.get("students_count", 0) for course in courses)
    
    return {
        "courses": courses,
        "total_courses": len(courses),
        "total_students": total_students
    }

@api_router.post("/instructor/courses", response_model=Course)
async def create_course(course_req: CreateCourseRequest, request: Request):
    user = await require_role(request, ["instructor", "admin"])
    
    course = {
        "course_id": f"course_{uuid.uuid4().hex[:12]}",
        "title": course_req.title,
        "description": course_req.description,
        "thumbnail": course_req.thumbnail,
        "instructor_id": user.user_id,
        "instructor_name": user.name,
        "status": "draft",
        "rating": 0.0,
        "students_count": 0,
        "duration": "0h",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.courses.insert_one(course)
    return Course(**course)

@api_router.post("/instructor/modules", response_model=Module)
async def create_module(module_req: CreateModuleRequest, request: Request):
    user = await require_role(request, ["instructor", "admin"])
    
    course = await db.courses.find_one({"course_id": module_req.course_id}, {"_id": 0})
    if not course or course["instructor_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    module = {
        "module_id": f"module_{uuid.uuid4().hex[:12]}",
        "course_id": module_req.course_id,
        "title": module_req.title,
        "order": module_req.order,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.modules.insert_one(module)
    return Module(**module)

@api_router.post("/instructor/videos", response_model=Video)
async def create_video(video_req: CreateVideoRequest, request: Request):
    user = await require_role(request, ["instructor", "admin"])
    
    module = await db.modules.find_one({"module_id": video_req.module_id}, {"_id": 0})
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    
    course = await db.courses.find_one({"course_id": module["course_id"]}, {"_id": 0})
    if not course or course["instructor_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    video = {
        "video_id": f"video_{uuid.uuid4().hex[:12]}",
        "module_id": video_req.module_id,
        "title": video_req.title,
        "video_url": video_req.video_url,
        "transcript": video_req.transcript,
        "duration": video_req.duration,
        "order": video_req.order,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.videos.insert_one(video)
    
    if video_req.transcript:
        await process_transcript(video["video_id"], video_req.transcript)
    
    return Video(**video)

@api_router.patch("/instructor/courses/{course_id}/status")
async def update_course_status(course_id: str, status_req: UpdateCourseStatusRequest, request: Request):
    user = await require_role(request, ["instructor", "admin"])
    
    course = await db.courses.find_one({"course_id": course_id}, {"_id": 0})
    if not course or course["instructor_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.courses.update_one(
        {"course_id": course_id},
        {"$set": {"status": status_req.status}}
    )
    
    return {"message": "Status updated"}

@api_router.delete("/instructor/courses/{course_id}")
async def delete_course(course_id: str, request: Request):
    user = await require_role(request, ["instructor", "admin"])
    
    course = await db.courses.find_one({"course_id": course_id}, {"_id": 0})
    if not course or course["instructor_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.courses.delete_one({"course_id": course_id})
    await db.modules.delete_many({"course_id": course_id})
    
    modules = await db.modules.find({"course_id": course_id}, {"_id": 0}).to_list(1000)
    for module in modules:
        await db.videos.delete_many({"module_id": module["module_id"]})
    
    return {"message": "Course deleted"}

# ============= AI ROUTES =============
async def process_transcript(video_id: str, transcript: str):
    """Process transcript into chunks and store embeddings"""
    chunks = []
    lines = transcript.split('\n')
    
    for line in lines:
        if '-->' in line:
            continue
        
        timestamp_match = re.match(r'\[(\d{2}:\d{2}(?::\d{2})?)\]', line)
        if timestamp_match:
            timestamp = timestamp_match.group(1)
            text = line[len(timestamp_match.group(0)):].strip()
            if text:
                chunks.append({"timestamp": timestamp, "text": text})
    
    if not chunks:
        chunks = [{"timestamp": "00:00", "text": transcript}]
    
    await db.video_transcripts.delete_one({"video_id": video_id})
    await db.video_transcripts.insert_one({
        "video_id": video_id,
        "chunks": chunks
    })

@api_router.post("/ai/ask")
async def ask_ai(question_req: AIQuestion, request: Request):
    user = await require_auth(request)
    
    if user.credits < 10:
        raise HTTPException(status_code=402, detail="Insufficient credits")
    
    transcript_doc = await db.video_transcripts.find_one({"video_id": question_req.video_id}, {"_id": 0})
    if not transcript_doc:
        raise HTTPException(status_code=404, detail="Transcript not found")
    
    chunks = transcript_doc.get("chunks", [])
    transcript_text = "\n".join([f"[{c['timestamp']}] {c['text']}" for c in chunks])
    
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"ai_{user.user_id}_{datetime.now().timestamp()}",
        system_message=f"""You are a helpful AI assistant analyzing a video transcript.
Transcript:
{transcript_text}

Answer questions about this video content. When relevant, provide the timestamp where the information can be found."""
    ).with_model("openai", "gpt-5.2")
    
    user_message = UserMessage(text=question_req.question)
    response = await chat.send_message(user_message)
    
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$inc": {"credits": -10}}
    )
    
    await db.ai_usage_logs.insert_one({
        "log_id": f"log_{uuid.uuid4().hex[:12]}",
        "user_id": user.user_id,
        "video_id": question_req.video_id,
        "question": question_req.question,
        "answer": response,
        "credits_used": 10,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    
    return {"answer": response, "credits_remaining": user.credits - 10}

# ============= PAYMENT ROUTES =============
@api_router.post("/payments/checkout")
async def create_checkout(checkout_req: CreateCheckoutRequest, request: Request):
    user = await require_auth(request)
    
    packages = {
        "free": {"amount": 0.0, "credits": 30},
        "basic": {"amount": 0.22, "credits": 50},
        "unlimited": {"amount": 0.55, "credits": 999999}
    }
    
    if checkout_req.package_type not in packages:
        raise HTTPException(status_code=400, detail="Invalid package type")
    
    package = packages[checkout_req.package_type]
    
    transaction = {
        "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
        "user_id": user.user_id,
        "amount": package["amount"],
        "credits": package["credits"],
        "status": "completed",
        "payment_method": "stripe",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.transactions.insert_one(transaction)
    
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$inc": {"credits": package["credits"]}}
    )
    
    return {"message": "Payment successful", "transaction": transaction}

@api_router.get("/payments/history")
async def get_payment_history(request: Request):
    user = await require_auth(request)
    transactions = await db.transactions.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return transactions

# ============= ADMIN ROUTES =============
@api_router.get("/admin/users")
async def get_all_users(request: Request):
    user = await require_role(request, ["admin"])
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    return users

@api_router.patch("/admin/users/{user_id}/role")
async def update_user_role(user_id: str, role: str, request: Request):
    user = await require_role(request, ["admin"])
    
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"role": role}}
    )
    
    return {"message": "Role updated"}

@api_router.get("/admin/analytics")
async def get_admin_analytics(request: Request):
    user = await require_role(request, ["admin"])
    
    total_users = await db.users.count_documents({})
    total_courses = await db.courses.count_documents({})
    total_enrollments = await db.enrollments.count_documents({})
    
    transactions = await db.transactions.find({"status": "completed"}, {"_id": 0}).to_list(10000)
    total_revenue = sum(t.get("amount", 0) for t in transactions)
    
    return {
        "total_users": total_users,
        "total_courses": total_courses,
        "total_enrollments": total_enrollments,
        "total_revenue": total_revenue
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
