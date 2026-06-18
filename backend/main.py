from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn

from database import connect_db, close_db
from routers import auth, patient, doctor
from services.ml_service import load_all_models

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Startup
    await connect_db()
    load_all_models()  # Pre-load all ML models
    yield
    # Shutdown
    await close_db()

app = FastAPI(title="AI Medical Diagnosis API", lifespan=lifespan)

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(patient.router)
app.include_router(doctor.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to AI Medical Diagnosis API"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
