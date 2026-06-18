from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class PredictionItem(BaseModel):
    label: str
    confidence: float

class ScanResponse(BaseModel):
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    image_url: str
    symptoms: Optional[str] = None
    predictions: List[PredictionItem]
    domain: str
    gradcam_url: Optional[str] = None
    status: str  # "pending", "approved", "rejected"
    doctor_id: Optional[str] = None
    doctor_name: Optional[str] = None
    created_at: datetime

class ScanStatusUpdate(BaseModel):
    status: str  # "approved" or "rejected"
