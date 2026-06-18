# MedAI: End-to-End AI Medical Diagnosis Platform

## 1. Executive Summary
MedAI is a comprehensive, full-stack medical diagnosis platform designed to assist healthcare professionals by providing AI-driven preliminary analysis of medical imagery. The platform bridges the gap between patients seeking initial screening and doctors needing efficient, AI-augmented review tools. 

Currently, the system supports two primary diagnostic pipelines:
1. **Chest X-Ray Analysis**: Detecting Pneumonia vs. Normal conditions.
2. **Skin Lesion Analysis**: Classifying Melanoma (Malignant) vs. Benign moles.

The application features a robust Role-Based Access Control (RBAC) system, ensuring secure, segmented experiences for both **Patients** and **Doctors**.

---

## 2. System Architecture & Tech Stack

The project is built on a modern, decoupled client-server architecture.

### **Frontend (Client-Side)**
* **Framework:** React 18 with TypeScript, managed via Vite.
* **Routing:** `react-router-dom` for secure, role-based navigation.
* **Styling:** Tailwind CSS for a modern, responsive, and glassmorphism-inspired UI.
* **State Management:** React Context API for global authentication state (`AuthContext`).
* **HTTP Client:** Axios with interceptors to automatically attach JWT authorization headers.
* **Icons & Animation:** `lucide-react` for iconography and `framer-motion` for fluid page transitions.

### **Backend (Server-Side)**
* **Framework:** FastAPI (Python), chosen for its asynchronous capabilities and automatic OpenAPI documentation.
* **Authentication:** JWT (JSON Web Tokens) with `bcrypt` for secure password hashing.
* **Database:** MongoDB Atlas (Cloud NoSQL), accessed asynchronously via the `motor` driver.
* **Storage:** Cloudinary API for secure, scalable hosting of uploaded medical scans and generated Grad-CAM heatmaps.
* **Machine Learning Integration:** TensorFlow/Keras models lazily loaded into memory on server startup to optimize inference speed.

### **Machine Learning Pipeline**
* **Models:** MobileNetV2 architecture utilized for both X-Ray and Skin Lesion classification.
* **Training Strategy:** Two-phase Transfer Learning:
  1. *Phase 1:* Freeze base model, train custom top classification layers.
  2. *Phase 2:* Unfreeze the top 50 layers of MobileNetV2 for deep fine-tuning.
* **Explainability:** Grad-CAM (Gradient-weighted Class Activation Mapping) is integrated to generate heatmaps highlighting the exact regions of the image that led the AI to its prediction, increasing trust and interpretability for doctors.

---

## 3. Core Use Cases & Features

### **For Patients**
* **Secure Registration/Login:** Create an account providing age, gender, and medical history.
* **Dashboard Overview:** View a grid of all past medical scans, their current review status (Pending, Approved, Rejected), and AI confidence scores.
* **New Scan Upload:** 
  * Select the domain (Chest X-Ray or Skin Lesion).
  * Upload an image (drag-and-drop).
  * Enter optional text describing symptoms.
* **Instant AI Results:** Receive immediate preliminary predictions (e.g., 94% Pneumonia) and view the Grad-CAM heatmap while waiting for doctor review.
* **Doctor Feedback:** View prescriptions and notes left by the reviewing doctor.

### **For Doctors**
* **Patient Management:** View a comprehensive list of all registered patients and their total scan counts.
* **Scan Review Workflow:** 
  * Open a specific scan to view the original image, the AI's Grad-CAM heatmap, the patient's reported symptoms, and the AI's confidence levels.
* **Medical Decision:** Choose to **Approve** or **Reject** the AI's preliminary diagnosis.
* **Consultation:** Add professional medical comments and issue prescriptions directly on the scan record.

---

## 4. The Complete User Flow

### **Phase A: Patient Uploads a Scan**
1. **Authentication:** Patient logs into the portal.
2. **Upload:** Patient navigates to "New Scan", selects "Skin Lesion", uploads an image of a mole, types "Itchy and growing", and clicks Analyze.
3. **Backend Processing:**
   * FastAPI receives the image.
   * Image is securely uploaded to Cloudinary.
   * Image is passed to the TensorFlow ML Service.
   * Model predicts "Malignant (Melanoma)" with 89% confidence.
   * Grad-CAM generates a heatmap, which is also uploaded to Cloudinary.
   * MongoDB stores a new `Scan` document linking the patient, URLs, predictions, and sets status to `Pending`.
4. **Result:** Patient immediately sees the AI prediction and heatmap on their screen.

### **Phase B: Doctor Reviews the Scan**
1. **Authentication:** Doctor logs into the portal.
2. **Dashboard:** Doctor sees the patient list, clicks on the patient from Phase A, and opens their pending scan.
3. **Analysis:** Doctor reviews the original image alongside the AI's Grad-CAM heatmap and the patient's reported symptoms.
4. **Action:** Doctor agrees with the AI, clicks **Approve Diagnosis**.
5. **Prescription:** Doctor fills out the comment section: *"Please schedule an in-person biopsy immediately."* and submits.
6. **Backend Processing:** MongoDB updates the scan status to `Approved` and appends the comment/prescription to the `comments` collection.

### **Phase C: Patient Views Results**
1. Patient checks their dashboard. The scan status has changed from yellow (Pending) to green (Approved).
2. Patient opens the scan and reads the doctor's urgent note to schedule a biopsy.

---

## 5. Directory Structure Overview
```text
majorProject/
├── backend/
│   ├── main.py                 # FastAPI entry point
│   ├── config.py               # Environment variables loader
│   ├── database.py             # MongoDB async connection
│   ├── middleware/             # JWT auth & RBAC enforcement
│   ├── routers/                # API Endpoints (auth, patient, doctor)
│   ├── schemas/                # Pydantic data validation models
│   ├── services/               # Core logic (auth, cloudinary, ml inference)
│   ├── ml_pipeline/            # Scripts to download data and train TF models
│   └── models/                 # Saved .h5 model weights
└── frontend/
    ├── src/
    │   ├── App.tsx             # React Router setup
    │   ├── api/axios.ts        # Axios client with JWT interceptors
    │   ├── context/            # AuthContext for global user state
    │   ├── components/         # Reusable UI (Navbar, ScanCard, ProtectedRoute)
    │   └── pages/              # Role-specific views (Login, DoctorDashboard, etc.)
```

---

## 6. Future Enhancements
* **Chatbot Integration:** Implement an LLM-based chatbot during the symptom collection phase to gather more structured anamnesis from the patient.
* **More Modalities:** Add support for Brain MRI (Tumor detection) or Retinal Scans (Diabetic Retinopathy).
* **PDF Reports:** Allow patients to download a generated PDF of their approved diagnosis and prescription.
