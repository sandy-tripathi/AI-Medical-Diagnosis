from fastapi import APIRouter, HTTPException, status, Depends, File, UploadFile, Form
from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId
from PIL import Image
import io

from middleware.auth import get_current_user, require_role
from database import scans_collection, comments_collection, users_collection
from services import cloudinary_service, ml_service
from schemas.user import UserProfileUpdate

router = APIRouter(prefix="/api/patient", tags=["Patient"])

@router.put("/profile")
async def update_profile(profile: UserProfileUpdate, user = Depends(require_role("patient"))):
    """Update patient profile (age, gender, medical history)."""
    update_data = {k: v for k, v in profile.model_dump().items() if v is not None}
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    await users_collection().update_one(
        {"_id": user["_id"]},
        {"$set": update_data}
    )
    
    return {"success": True, "message": "Profile updated successfully"}

@router.post("/scan")
async def upload_scan(
    file: UploadFile = File(...),
    symptoms: Optional[str] = Form(None),
    scan_type: str = Form("xray"),
    user = Depends(require_role("patient"))
):
    """Upload a medical scan, run AI inference, store results in MongoDB + Cloudinary."""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    if scan_type not in ["xray", "skin"]:
        raise HTTPException(status_code=400, detail="scan_type must be 'xray' or 'skin'")
    
    try:
        # Read and process image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        
        # 1. Upload original image to Cloudinary
        original_upload = cloudinary_service.upload_image(contents, folder="medai/scans")
        
        # 2. Run AI inference (routes to correct model)
        predictions, domain = ml_service.predict(image, scan_type)
        
        # 3. Generate and upload Grad-CAM
        gradcam_bytes = ml_service.generate_gradcam(image)
        gradcam_upload = cloudinary_service.upload_image(gradcam_bytes, folder="medai/gradcam")
        
        # 4. Store scan record in MongoDB
        scan_doc = {
            "patient_id": user["_id"],
            "patient_name": user["full_name"],
            "image_url": original_upload["url"],
            "cloudinary_public_id": original_upload["public_id"],
            "symptoms": symptoms,
            "predictions": predictions,
            "domain": domain,
            "scan_type": scan_type,
            "gradcam_url": gradcam_upload["url"],
            "gradcam_public_id": gradcam_upload["public_id"],
            "status": "pending",
            "doctor_id": None,
            "doctor_name": None,
            "created_at": datetime.now(timezone.utc)
        }
        
        result = await scans_collection().insert_one(scan_doc)
        scan_doc["_id"] = result.inserted_id
        
        return {
            "success": True,
            "data": {
                "id": str(result.inserted_id),
                "image_url": original_upload["url"],
                "gradcam_url": gradcam_upload["url"],
                "predictions": predictions,
                "domain": domain,
                "symptoms": symptoms,
                "status": "pending",
                "created_at": scan_doc["created_at"].isoformat()
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/scans")
async def get_my_scans(user = Depends(require_role("patient"))):
    """Get all scans for the logged-in patient."""
    cursor = scans_collection().find({"patient_id": user["_id"]}).sort("created_at", -1)
    scans = []
    async for scan in cursor:
        scans.append({
            "id": str(scan["_id"]),
            "image_url": scan["image_url"],
            "predictions": scan["predictions"],
            "domain": scan["domain"],
            "status": scan["status"],
            "symptoms": scan.get("symptoms"),
            "doctor_name": scan.get("doctor_name"),
            "created_at": scan["created_at"].isoformat()
        })
    
    return {"success": True, "scans": scans}

@router.get("/scan/{scan_id}")
async def get_scan_detail(scan_id: str, user = Depends(require_role("patient"))):
    """Get a single scan with its comments."""
    scan = await scans_collection().find_one({
        "_id": ObjectId(scan_id),
        "patient_id": user["_id"]
    })
    
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    # Get comments for this scan
    cursor = comments_collection().find({"scan_id": ObjectId(scan_id)}).sort("created_at", 1)
    comments = []
    async for comment in cursor:
        comments.append({
            "id": str(comment["_id"]),
            "doctor_name": comment["doctor_name"],
            "comment": comment["comment"],
            "prescription": comment.get("prescription"),
            "created_at": comment["created_at"].isoformat()
        })
    
    return {
        "success": True,
        "scan": {
            "id": str(scan["_id"]),
            "image_url": scan["image_url"],
            "gradcam_url": scan.get("gradcam_url"),
            "predictions": scan["predictions"],
            "domain": scan["domain"],
            "symptoms": scan.get("symptoms"),
            "status": scan["status"],
            "doctor_name": scan.get("doctor_name"),
            "created_at": scan["created_at"].isoformat(),
            "comments": comments
        }
    }
