from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class CommentCreate(BaseModel):
    comment: str
    prescription: Optional[str] = None

class CommentResponse(BaseModel):
    id: str
    scan_id: str
    doctor_id: str
    doctor_name: str
    comment: str
    prescription: Optional[str] = None
    created_at: datetime
