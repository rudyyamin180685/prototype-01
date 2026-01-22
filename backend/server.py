from fastapi import FastAPI, APIRouter, HTTPException, Depends, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import asyncio
import random
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    role: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: str = "viewer"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class Personnel(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    employee_id: str
    department: str
    role: str
    status: str
    latitude: float
    longitude: float
    floor: int = 1
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PersonnelCreate(BaseModel):
    name: str
    employee_id: str
    department: str
    role: str
    latitude: float = 40.7128
    longitude: float = -74.0060
    floor: int = 1

class LocationUpdate(BaseModel):
    latitude: float
    longitude: float
    floor: int
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Zone(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    zone_type: str
    coordinates: List[List[float]]
    floor: int = 1
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ZoneCreate(BaseModel):
    name: str
    zone_type: str
    coordinates: List[List[float]]
    floor: int = 1

class Alert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    alert_type: str
    severity: str
    personnel_id: str
    personnel_name: str
    zone_id: str
    zone_name: str
    message: str
    is_read: bool = False
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AlertUpdate(BaseModel):
    is_read: bool

class PatrolTask(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task_name: str
    description: str
    assigned_to: Optional[str] = None
    assigned_name: Optional[str] = None
    checkpoints: List[dict]
    status: str = "pending"
    priority: str = "medium"
    due_date: Optional[datetime] = None
    completed_checkpoints: List[str] = []
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

class PatrolTaskCreate(BaseModel):
    task_name: str
    description: str
    assigned_to: Optional[str] = None
    checkpoints: List[dict]
    priority: str = "medium"
    due_date: Optional[datetime] = None

class PatrolTaskUpdate(BaseModel):
    status: Optional[str] = None
    completed_checkpoints: Optional[List[str]] = None
    completed_at: Optional[datetime] = None

class DutySchedule(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    personnel_id: str
    personnel_name: str
    shift_name: str
    start_time: datetime
    end_time: datetime
    status: str = "scheduled"
    checked_in_at: Optional[datetime] = None
    checked_out_at: Optional[datetime] = None
    location_at_checkin: Optional[dict] = None
    location_at_checkout: Optional[dict] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DutyScheduleCreate(BaseModel):
    personnel_id: str
    shift_name: str
    start_time: datetime
    end_time: datetime
    notes: Optional[str] = None

class DutyScheduleUpdate(BaseModel):
    status: Optional[str] = None
    checked_in_at: Optional[datetime] = None
    checked_out_at: Optional[datetime] = None
    location_at_checkin: Optional[dict] = None
    location_at_checkout: Optional[dict] = None

class DutyViolation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    duty_id: str
    personnel_id: str
    personnel_name: str
    violation_type: str
    severity: str
    description: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                pass

manager = ConnectionManager()

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return User(**user)

@api_router.post("/auth/register", response_model=Token)
async def register(user_input: UserCreate):
    existing_user = await db.users.find_one({"email": user_input.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = get_password_hash(user_input.password)
    user = User(
        email=user_input.email,
        full_name=user_input.full_name,
        role=user_input.role
    )
    
    user_doc = user.model_dump()
    user_doc['hashed_password'] = hashed_password
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    
    await db.users.insert_one(user_doc)
    
    access_token = create_access_token(data={"sub": user.id})
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(user_input: UserLogin):
    user_doc = await db.users.find_one({"email": user_input.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(user_input.password, user_doc['hashed_password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**{k: v for k, v in user_doc.items() if k != 'hashed_password'})
    access_token = create_access_token(data={"sub": user.id})
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.post("/personnel", response_model=Personnel)
async def create_personnel(personnel_input: PersonnelCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    personnel = Personnel(
        **personnel_input.model_dump(),
        status="active"
    )
    
    personnel_doc = personnel.model_dump()
    personnel_doc['last_updated'] = personnel_doc['last_updated'].isoformat()
    
    await db.personnel.insert_one(personnel_doc)
    return personnel

@api_router.get("/personnel", response_model=List[Personnel])
async def get_personnel(current_user: User = Depends(get_current_user)):
    personnel_list = await db.personnel.find({}, {"_id": 0}).to_list(1000)
    
    for p in personnel_list:
        if isinstance(p.get('last_updated'), str):
            p['last_updated'] = datetime.fromisoformat(p['last_updated'])
    
    return personnel_list

@api_router.get("/personnel/{personnel_id}", response_model=Personnel)
async def get_personnel_by_id(personnel_id: str, current_user: User = Depends(get_current_user)):
    personnel = await db.personnel.find_one({"id": personnel_id}, {"_id": 0})
    if not personnel:
        raise HTTPException(status_code=404, detail="Personnel not found")
    
    if isinstance(personnel.get('last_updated'), str):
        personnel['last_updated'] = datetime.fromisoformat(personnel['last_updated'])
    
    return Personnel(**personnel)

@api_router.put("/personnel/{personnel_id}", response_model=Personnel)
async def update_personnel(personnel_id: str, personnel_input: PersonnelCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    existing = await db.personnel.find_one({"id": personnel_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Personnel not found")
    
    update_data = personnel_input.model_dump()
    update_data['last_updated'] = datetime.now(timezone.utc).isoformat()
    
    await db.personnel.update_one({"id": personnel_id}, {"$set": update_data})
    
    updated = await db.personnel.find_one({"id": personnel_id}, {"_id": 0})
    if isinstance(updated.get('last_updated'), str):
        updated['last_updated'] = datetime.fromisoformat(updated['last_updated'])
    
    return Personnel(**updated)

@api_router.delete("/personnel/{personnel_id}")
async def delete_personnel(personnel_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    result = await db.personnel.delete_one({"id": personnel_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Personnel not found")
    
    return {"message": "Personnel deleted successfully"}

@api_router.post("/zones", response_model=Zone)
async def create_zone(zone_input: ZoneCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    zone = Zone(**zone_input.model_dump())
    zone_doc = zone.model_dump()
    zone_doc['created_at'] = zone_doc['created_at'].isoformat()
    
    await db.zones.insert_one(zone_doc)
    return zone

@api_router.get("/zones", response_model=List[Zone])
async def get_zones(current_user: User = Depends(get_current_user)):
    zones = await db.zones.find({}, {"_id": 0}).to_list(1000)
    
    for z in zones:
        if isinstance(z.get('created_at'), str):
            z['created_at'] = datetime.fromisoformat(z['created_at'])
    
    return zones

@api_router.delete("/zones/{zone_id}")
async def delete_zone(zone_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    result = await db.zones.delete_one({"id": zone_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Zone not found")
    
    return {"message": "Zone deleted successfully"}

@api_router.get("/alerts", response_model=List[Alert])
async def get_alerts(current_user: User = Depends(get_current_user)):
    alerts = await db.alerts.find({}, {"_id": 0}).sort("timestamp", -1).limit(100).to_list(100)
    
    for alert in alerts:
        if isinstance(alert.get('timestamp'), str):
            alert['timestamp'] = datetime.fromisoformat(alert['timestamp'])
    
    return alerts

@api_router.get("/alerts/unread/count")
async def get_unread_alerts_count(current_user: User = Depends(get_current_user)):
    count = await db.alerts.count_documents({"is_read": False})
    return {"count": count}

@api_router.put("/alerts/{alert_id}", response_model=Alert)
async def update_alert(alert_id: str, alert_update: AlertUpdate, current_user: User = Depends(get_current_user)):
    result = await db.alerts.update_one(
        {"id": alert_id},
        {"$set": {"is_read": alert_update.is_read}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    updated = await db.alerts.find_one({"id": alert_id}, {"_id": 0})
    if isinstance(updated.get('timestamp'), str):
        updated['timestamp'] = datetime.fromisoformat(updated['timestamp'])
    
    return Alert(**updated)

@api_router.put("/alerts/mark-all-read")
async def mark_all_alerts_read(current_user: User = Depends(get_current_user)):
    await db.alerts.update_many({}, {"$set": {"is_read": True}})
    return {"message": "All alerts marked as read"}

@api_router.delete("/alerts/{alert_id}")
async def delete_alert(alert_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    result = await db.alerts.delete_one({"id": alert_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    
    return {"message": "Alert deleted successfully"}

@api_router.post("/patrol-tasks", response_model=PatrolTask)
async def create_patrol_task(task_input: PatrolTaskCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    assigned_name = None
    if task_input.assigned_to:
        personnel = await db.personnel.find_one({"id": task_input.assigned_to}, {"_id": 0})
        if personnel:
            assigned_name = personnel["name"]
    
    task = PatrolTask(
        **task_input.model_dump(),
        assigned_name=assigned_name,
        created_by=current_user.id
    )
    
    task_doc = task.model_dump()
    task_doc['created_at'] = task_doc['created_at'].isoformat()
    if task_doc.get('due_date'):
        task_doc['due_date'] = task_doc['due_date'].isoformat()
    if task_doc.get('completed_at'):
        task_doc['completed_at'] = task_doc['completed_at'].isoformat()
    
    await db.patrol_tasks.insert_one(task_doc)
    return task

@api_router.get("/patrol-tasks", response_model=List[PatrolTask])
async def get_patrol_tasks(current_user: User = Depends(get_current_user)):
    query = {}
    if current_user.role == "viewer":
        personnel = await db.personnel.find_one({"name": current_user.full_name}, {"_id": 0})
        if personnel:
            query = {"assigned_to": personnel["id"]}
    
    tasks = await db.patrol_tasks.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for task in tasks:
        if isinstance(task.get('created_at'), str):
            task['created_at'] = datetime.fromisoformat(task['created_at'])
        if task.get('due_date') and isinstance(task['due_date'], str):
            task['due_date'] = datetime.fromisoformat(task['due_date'])
        if task.get('completed_at') and isinstance(task['completed_at'], str):
            task['completed_at'] = datetime.fromisoformat(task['completed_at'])
    
    return tasks

@api_router.get("/patrol-tasks/{task_id}", response_model=PatrolTask)
async def get_patrol_task(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.patrol_tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if isinstance(task.get('created_at'), str):
        task['created_at'] = datetime.fromisoformat(task['created_at'])
    if task.get('due_date') and isinstance(task['due_date'], str):
        task['due_date'] = datetime.fromisoformat(task['due_date'])
    if task.get('completed_at') and isinstance(task['completed_at'], str):
        task['completed_at'] = datetime.fromisoformat(task['completed_at'])
    
    return PatrolTask(**task)

@api_router.put("/patrol-tasks/{task_id}", response_model=PatrolTask)
async def update_patrol_task(task_id: str, task_update: PatrolTaskUpdate, current_user: User = Depends(get_current_user)):
    existing = await db.patrol_tasks.find_one({"id": task_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = {k: v for k, v in task_update.model_dump().items() if v is not None}
    
    if update_data.get('completed_at'):
        update_data['completed_at'] = update_data['completed_at'].isoformat()
    
    await db.patrol_tasks.update_one({"id": task_id}, {"$set": update_data})
    
    updated = await db.patrol_tasks.find_one({"id": task_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    if updated.get('due_date') and isinstance(updated['due_date'], str):
        updated['due_date'] = datetime.fromisoformat(updated['due_date'])
    if updated.get('completed_at') and isinstance(updated['completed_at'], str):
        updated['completed_at'] = datetime.fromisoformat(updated['completed_at'])
    
    return PatrolTask(**updated)

@api_router.delete("/patrol-tasks/{task_id}")
async def delete_patrol_task(task_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    result = await db.patrol_tasks.delete_one({"id": task_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return {"message": "Patrol task deleted successfully"}

@api_router.post("/duty-schedules", response_model=DutySchedule)
async def create_duty_schedule(schedule_input: DutyScheduleCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    personnel = await db.personnel.find_one({"id": schedule_input.personnel_id}, {"_id": 0})
    if not personnel:
        raise HTTPException(status_code=404, detail="Personnel not found")
    
    schedule = DutySchedule(
        **schedule_input.model_dump(),
        personnel_name=personnel["name"]
    )
    
    schedule_doc = schedule.model_dump()
    schedule_doc['created_at'] = schedule_doc['created_at'].isoformat()
    schedule_doc['start_time'] = schedule_doc['start_time'].isoformat()
    schedule_doc['end_time'] = schedule_doc['end_time'].isoformat()
    if schedule_doc.get('checked_in_at'):
        schedule_doc['checked_in_at'] = schedule_doc['checked_in_at'].isoformat()
    if schedule_doc.get('checked_out_at'):
        schedule_doc['checked_out_at'] = schedule_doc['checked_out_at'].isoformat()
    
    await db.duty_schedules.insert_one(schedule_doc)
    return schedule

@api_router.get("/duty-schedules", response_model=List[DutySchedule])
async def get_duty_schedules(current_user: User = Depends(get_current_user), status: Optional[str] = None):
    query = {}
    if status:
        query["status"] = status
    
    schedules = await db.duty_schedules.find(query, {"_id": 0}).sort("start_time", -1).limit(500).to_list(500)
    
    for schedule in schedules:
        if isinstance(schedule.get('created_at'), str):
            schedule['created_at'] = datetime.fromisoformat(schedule['created_at'])
        if isinstance(schedule.get('start_time'), str):
            schedule['start_time'] = datetime.fromisoformat(schedule['start_time'])
        if isinstance(schedule.get('end_time'), str):
            schedule['end_time'] = datetime.fromisoformat(schedule['end_time'])
        if schedule.get('checked_in_at') and isinstance(schedule['checked_in_at'], str):
            schedule['checked_in_at'] = datetime.fromisoformat(schedule['checked_in_at'])
        if schedule.get('checked_out_at') and isinstance(schedule['checked_out_at'], str):
            schedule['checked_out_at'] = datetime.fromisoformat(schedule['checked_out_at'])
    
    return schedules

@api_router.get("/duty-schedules/active")
async def get_active_duty_schedules(current_user: User = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    schedules = await db.duty_schedules.find({
        "status": {"$in": ["scheduled", "on_duty"]},
        "start_time": {"$lte": now.isoformat()},
        "end_time": {"$gte": now.isoformat()}
    }, {"_id": 0}).to_list(100)
    
    for schedule in schedules:
        if isinstance(schedule.get('start_time'), str):
            schedule['start_time'] = datetime.fromisoformat(schedule['start_time'])
        if isinstance(schedule.get('end_time'), str):
            schedule['end_time'] = datetime.fromisoformat(schedule['end_time'])
    
    return schedules

@api_router.put("/duty-schedules/{schedule_id}/check-in")
async def check_in_duty(schedule_id: str, current_user: User = Depends(get_current_user)):
    schedule = await db.duty_schedules.find_one({"id": schedule_id})
    if not schedule:
        raise HTTPException(status_code=404, detail="Duty schedule not found")
    
    personnel = await db.personnel.find_one({"id": schedule["personnel_id"]}, {"_id": 0})
    
    update_data = {
        "status": "on_duty",
        "checked_in_at": datetime.now(timezone.utc).isoformat()
    }
    
    if personnel:
        update_data["location_at_checkin"] = {
            "latitude": personnel.get("latitude"),
            "longitude": personnel.get("longitude")
        }
    
    await db.duty_schedules.update_one({"id": schedule_id}, {"$set": update_data})
    
    return {"message": "Checked in successfully"}

@api_router.put("/duty-schedules/{schedule_id}/check-out")
async def check_out_duty(schedule_id: str, current_user: User = Depends(get_current_user)):
    schedule = await db.duty_schedules.find_one({"id": schedule_id})
    if not schedule:
        raise HTTPException(status_code=404, detail="Duty schedule not found")
    
    personnel = await db.personnel.find_one({"id": schedule["personnel_id"]}, {"_id": 0})
    
    update_data = {
        "status": "completed",
        "checked_out_at": datetime.now(timezone.utc).isoformat()
    }
    
    if personnel:
        update_data["location_at_checkout"] = {
            "latitude": personnel.get("latitude"),
            "longitude": personnel.get("longitude")
        }
    
    await db.duty_schedules.update_one({"id": schedule_id}, {"$set": update_data})
    
    return {"message": "Checked out successfully"}

@api_router.get("/duty-violations", response_model=List[DutyViolation])
async def get_duty_violations(current_user: User = Depends(get_current_user)):
    violations = await db.duty_violations.find({}, {"_id": 0}).sort("timestamp", -1).limit(100).to_list(100)
    
    for violation in violations:
        if isinstance(violation.get('timestamp'), str):
            violation['timestamp'] = datetime.fromisoformat(violation['timestamp'])
    
    return violations

@api_router.delete("/duty-schedules/{schedule_id}")
async def delete_duty_schedule(schedule_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    result = await db.duty_schedules.delete_one({"id": schedule_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Duty schedule not found")
    
    return {"message": "Duty schedule deleted successfully"}

@api_router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

async def check_duty_violations():
    """Check for duty-related violations and generate alerts"""
    while True:
        try:
            now = datetime.now(timezone.utc)
            
            # Check for late check-ins (scheduled duty started but not checked in after 15 minutes)
            late_threshold = (now - timedelta(minutes=15)).isoformat()
            late_schedules = await db.duty_schedules.find({
                "status": "scheduled",
                "start_time": {"$lte": late_threshold}
            }, {"_id": 0}).to_list(100)
            
            for schedule in late_schedules:
                # Check if violation already exists
                existing = await db.duty_violations.find_one({
                    "duty_id": schedule["id"],
                    "violation_type": "late_checkin"
                })
                
                if not existing:
                    violation = DutyViolation(
                        duty_id=schedule["id"],
                        personnel_id=schedule["personnel_id"],
                        personnel_name=schedule["personnel_name"],
                        violation_type="late_checkin",
                        severity="warning",
                        description=f"{schedule['personnel_name']} failed to check in for {schedule['shift_name']} shift"
                    )
                    
                    violation_doc = violation.model_dump()
                    violation_doc['timestamp'] = violation_doc['timestamp'].isoformat()
                    await db.duty_violations.insert_one(violation_doc)
                    
                    # Create alert
                    alert = Alert(
                        alert_type="duty_violation",
                        severity="warning",
                        personnel_id=schedule["personnel_id"],
                        personnel_name=schedule["personnel_name"],
                        zone_id="",
                        zone_name="Duty",
                        message=f"{schedule['personnel_name']} missed check-in for {schedule['shift_name']}"
                    )
                    
                    alert_doc = alert.model_dump()
                    alert_doc['timestamp'] = alert_doc['timestamp'].isoformat()
                    await db.alerts.insert_one(alert_doc)
                    
                    await manager.broadcast(json.dumps({
                        "type": "alert",
                        "data": alert_doc
                    }))
            
            # Check for duty overtime (on duty for more than scheduled time + 30 minutes)
            overtime_schedules = await db.duty_schedules.find({
                "status": "on_duty",
                "end_time": {"$lte": (now - timedelta(minutes=30)).isoformat()}
            }, {"_id": 0}).to_list(100)
            
            for schedule in overtime_schedules:
                existing = await db.duty_violations.find_one({
                    "duty_id": schedule["id"],
                    "violation_type": "overtime"
                })
                
                if not existing:
                    violation = DutyViolation(
                        duty_id=schedule["id"],
                        personnel_id=schedule["personnel_id"],
                        personnel_name=schedule["personnel_name"],
                        violation_type="overtime",
                        severity="info",
                        description=f"{schedule['personnel_name']} exceeded duty hours for {schedule['shift_name']}"
                    )
                    
                    violation_doc = violation.model_dump()
                    violation_doc['timestamp'] = violation_doc['timestamp'].isoformat()
                    await db.duty_violations.insert_one(violation_doc)
                    
                    alert = Alert(
                        alert_type="duty_violation",
                        severity="info",
                        personnel_id=schedule["personnel_id"],
                        personnel_name=schedule["personnel_name"],
                        zone_id="",
                        zone_name="Duty",
                        message=f"{schedule['personnel_name']} working overtime on {schedule['shift_name']}"
                    )
                    
                    alert_doc = alert.model_dump()
                    alert_doc['timestamp'] = alert_doc['timestamp'].isoformat()
                    await db.alerts.insert_one(alert_doc)
                    
                    await manager.broadcast(json.dumps({
                        "type": "alert",
                        "data": alert_doc
                    }))
            
            await asyncio.sleep(60)  # Check every minute
        except Exception as e:
            logger.error(f"Error in check_duty_violations: {e}")
            await asyncio.sleep(60)

async def simulate_personnel_movement():
    while True:
        try:
            personnel_list = await db.personnel.find({}, {"_id": 0}).to_list(1000)
            zones_list = await db.zones.find({}, {"_id": 0}).to_list(1000)
            
            for person in personnel_list:
                lat_change = random.uniform(-0.0005, 0.0005)
                lng_change = random.uniform(-0.0005, 0.0005)
                
                new_lat = person['latitude'] + lat_change
                new_lng = person['longitude'] + lng_change
                
                await db.personnel.update_one(
                    {"id": person['id']},
                    {"$set": {
                        "latitude": new_lat,
                        "longitude": new_lng,
                        "last_updated": datetime.now(timezone.utc).isoformat()
                    }}
                )
                
                # Check for geofence breaches
                for zone in zones_list:
                    if zone['zone_type'] in ['restricted', 'danger'] and zone['floor'] == person.get('floor', 1):
                        if is_point_in_polygon(new_lat, new_lng, zone['coordinates']):
                            # Check if alert already exists in last 5 minutes
                            recent_alert = await db.alerts.find_one({
                                "personnel_id": person['id'],
                                "zone_id": zone['id'],
                                "timestamp": {"$gte": (datetime.now(timezone.utc) - timedelta(minutes=5)).isoformat()}
                            })
                            
                            if not recent_alert:
                                severity = "critical" if zone['zone_type'] == 'danger' else "warning"
                                alert = Alert(
                                    alert_type="geofence_breach",
                                    severity=severity,
                                    personnel_id=person['id'],
                                    personnel_name=person['name'],
                                    zone_id=zone['id'],
                                    zone_name=zone['name'],
                                    message=f"{person['name']} entered {zone['zone_type']} zone: {zone['name']}"
                                )
                                
                                alert_doc = alert.model_dump()
                                alert_doc['timestamp'] = alert_doc['timestamp'].isoformat()
                                await db.alerts.insert_one(alert_doc)
                                
                                # Broadcast alert via WebSocket
                                await manager.broadcast(json.dumps({
                                    "type": "alert",
                                    "data": alert_doc
                                }))
                
                update_data = {
                    "id": person['id'],
                    "latitude": new_lat,
                    "longitude": new_lng,
                    "last_updated": datetime.now(timezone.utc).isoformat()
                }
                
                await manager.broadcast(json.dumps({
                    "type": "location",
                    "data": update_data
                }))
            
            await asyncio.sleep(3)
        except Exception as e:
            logger.error(f"Error in simulate_personnel_movement: {e}")
            await asyncio.sleep(5)

def is_point_in_polygon(lat, lng, polygon):
    """Check if a point is inside a polygon using ray casting algorithm"""
    x, y = lat, lng
    n = len(polygon)
    inside = False
    
    p1x, p1y = polygon[0]
    for i in range(n + 1):
        p2x, p2y = polygon[i % n]
        if y > min(p1y, p2y):
            if y <= max(p1y, p2y):
                if x <= max(p1x, p2x):
                    if p1y != p2y:
                        xinters = (y - p1y) * (p2x - p1x) / (p2y - p1y) + p1x
                    if p1x == p2x or x <= xinters:
                        inside = not inside
        p1x, p1y = p2x, p2y
    
    return inside

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(simulate_personnel_movement())
    asyncio.create_task(check_duty_violations())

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
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()