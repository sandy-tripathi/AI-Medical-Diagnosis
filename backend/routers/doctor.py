from fastapi import APIRouter, HTTPException, status, Depends
from datetime import datetime, timezone
from bson import ObjectId

from middleware.auth import require_role
from database import scans_collection, comments_collection, users_collection
from schemas.comment import CommentCreate
from schemas.scan import ScanStatusUpdate

router = APIRouter(prefix="/api/doctor", tags=["Doctor"])

@router.get("/patients")
async def get_patients(user = Depends(require_role("doctor"))):
    """Get all patients who have uploaded scans."""
    # Get distinct patient IDs from scans
    pipeline = [
        {"$group": {
            "_id": "$patient_id",
            "patient_name": {"$first": "$patient_name"},
            "scan_count": {"$sum": 1},
            "latest_scan": {"$max": "$created_at"}
        }},
        {"$sort": {"latest_scan": -1}}
    ]
    
    patients = []
    async for doc in scans_collection().aggregate(pipeline):
        # Get patient details
        patient = await users_collection().find_one({"_id": doc["_id"]})
        patients.append({
            "id": str(doc["_id"]),
            "full_name": doc.get("patient_name") or (patient["full_name"] if patient else "Unknown"),
            "email": patient.get("email", "") if patient else "",
            "age": patient.get("age") if patient else None,
            "gender": patient.get("gender") if patient else None,
            "scan_count": doc["scan_count"],
            "latest_scan": doc["latest_scan"].isoformat()
        })
    
    return {"success": True, "patients": patients}

@router.get("/patient/{patient_id}/scans")
async def get_patient_scans(patient_id: str, user = Depends(require_role("doctor"))):
    """Get all scans for a specific patient."""
    patient = await users_collection().find_one({"_id": ObjectId(patient_id)})
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    cursor = scans_collection().find(
        {"patient_id": ObjectId(patient_id)}
    ).sort("created_at", -1)
    
    scans = []
    async for scan in cursor:
        scans.append({
            "id": str(scan["_id"]),
            "image_url": scan["image_url"],
            "predictions": scan["predictions"],
            "domain": scan["domain"],
            "status": scan["status"],
            "symptoms": scan.get("symptoms"),
            "created_at": scan["created_at"].isoformat()
        })
    
    return {
        "success": True,
        "patient": {
            "id": str(patient["_id"]),
            "full_name": patient["full_name"],
            "email": patient["email"],
            "age": patient.get("age"),
            "gender": patient.get("gender"),
            "medical_history": patient.get("medical_history"),
        },
        "scans": scans
    }

@router.get("/scan/{scan_id}")
async def get_scan_detail(scan_id: str, user = Depends(require_role("doctor"))):
    """Get full scan details including AI results and comments."""
    scan = await scans_collection().find_one({"_id": ObjectId(scan_id)})
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    # Get patient info
    patient = await users_collection().find_one({"_id": scan["patient_id"]})
    
    # Get comments
    cursor = comments_collection().find({"scan_id": ObjectId(scan_id)}).sort("created_at", 1)
    comments = []
    async for comment in cursor:
        comments.append({
            "id": str(comment["_id"]),
            "doctor_id": str(comment["doctor_id"]),
            "doctor_name": comment["doctor_name"],
            "comment": comment["comment"],
            "prescription": comment.get("prescription"),
            "created_at": comment["created_at"].isoformat()
        })
    
    return {
        "success": True,
        "scan": {
            "id": str(scan["_id"]),
            "patient_id": str(scan["patient_id"]),
            "patient_name": patient["full_name"] if patient else "Unknown",
            "patient_age": patient.get("age") if patient else None,
            "patient_gender": patient.get("gender") if patient else None,
            "patient_history": patient.get("medical_history") if patient else None,
            "image_url": scan["image_url"],
            "gradcam_url": scan.get("gradcam_url"),
            "predictions": scan["predictions"],
            "domain": scan["domain"],
            "symptoms": scan.get("symptoms"),
            "status": scan["status"],
            "created_at": scan["created_at"].isoformat(),
            "comments": comments
        }
    }

@router.post("/scan/{scan_id}/comment")
async def add_comment(scan_id: str, comment_data: CommentCreate, user = Depends(require_role("doctor"))):
    """Add a comment or prescription to a scan."""
    scan = await scans_collection().find_one({"_id": ObjectId(scan_id)})
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    comment_doc = {
        "scan_id": ObjectId(scan_id),
        "doctor_id": user["_id"],
        "doctor_name": user["full_name"],
        "comment": comment_data.comment,
        "prescription": comment_data.prescription,
        "created_at": datetime.now(timezone.utc)
    }
    
    result = await comments_collection().insert_one(comment_doc)
    
    # Update scan with doctor info
    await scans_collection().update_one(
        {"_id": ObjectId(scan_id)},
        {"$set": {
            "doctor_id": user["_id"],
            "doctor_name": user["full_name"]
        }}
    )
    
    return {
        "success": True,
        "comment": {
            "id": str(result.inserted_id),
            "doctor_name": user["full_name"],
            "comment": comment_data.comment,
            "prescription": comment_data.prescription,
            "created_at": comment_doc["created_at"].isoformat()
        }
    }

@router.put("/scan/{scan_id}/status")
async def update_scan_status(scan_id: str, status_data: ScanStatusUpdate, user = Depends(require_role("doctor"))):
    """Approve or reject an AI diagnosis."""
    if status_data.status not in ["approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Status must be 'approved' or 'rejected'")
    
    scan = await scans_collection().find_one({"_id": ObjectId(scan_id)})
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    await scans_collection().update_one(
        {"_id": ObjectId(scan_id)},
        {"$set": {
            "status": status_data.status,
            "doctor_id": user["_id"],
            "doctor_name": user["full_name"]
        }}
    )
    
    return {"success": True, "message": f"Scan {status_data.status} successfully"}
