from fastapi import APIRouter, HTTPException, status, Depends
from datetime import datetime, timezone
from bson import ObjectId
from schemas.user import UserRegister, UserLogin, UserResponse, UserProfileUpdate
from services.auth_service import hash_password, verify_password, create_access_token
from database import users_collection
from middleware.auth import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register")
async def register(user_data: UserRegister):
    """Register a new user (patient or doctor)."""
    # Validate role
    if user_data.role not in ["patient", "doctor"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role must be 'patient' or 'doctor'"
        )
    
    # Check if email already exists
    existing = await users_collection().find_one({"email": user_data.email})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )
    
    # Create user document
    user_doc = {
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "full_name": user_data.full_name,
        "role": user_data.role,
        "age": user_data.age,
        "gender": user_data.gender,
        "medical_history": user_data.medical_history,
        "created_at": datetime.now(timezone.utc)
    }
    
    result = await users_collection().insert_one(user_doc)
    
    # Create JWT token
    token = create_access_token({"sub": str(result.inserted_id), "role": user_data.role})
    
    return {
        "success": True,
        "token": token,
        "user": {
            "id": str(result.inserted_id),
            "email": user_data.email,
            "full_name": user_data.full_name,
            "role": user_data.role,
            "age": user_data.age,
            "gender": user_data.gender,
            "medical_history": user_data.medical_history,
        }
    }

@router.post("/login")
async def login(credentials: UserLogin):
    """Login with email and password, returns JWT token."""
    user = await users_collection().find_one({"email": credentials.email})
    
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    token = create_access_token({"sub": str(user["_id"]), "role": user["role"]})
    
    return {
        "success": True,
        "token": token,
        "user": {
            "id": str(user["_id"]),
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"],
            "age": user.get("age"),
            "gender": user.get("gender"),
            "medical_history": user.get("medical_history"),
        }
    }

@router.get("/me")
async def get_me(user = Depends(get_current_user)):
    """Get the current authenticated user's profile."""
    return {
        "success": True,
        "user": {
            "id": str(user["_id"]),
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"],
            "age": user.get("age"),
            "gender": user.get("gender"),
            "medical_history": user.get("medical_history"),
        }
    }
