# AI Medical Diagnosis Web Application

## Setup & Run Instructions

This application is split into two parts: Frontend (React) and Backend (FastAPI).

### 1. Start the Backend

Open a new terminal and run:

```bash
cd backend
pip install -r requirements.txt
python main.py
```

The backend API will run on `http://localhost:8000`.

### 2. Start the Frontend

Open a second terminal and run:

```bash
cd frontend
npm run dev
```

The frontend UI will run on `http://localhost:5173`.
Open your browser and navigate to that URL to test the Image Upload and AI Prediction flow.

## What is implemented?

- **Frontend:** A modern UI with drag-and-drop image upload, beautiful loaders, and a results dashboard.
- **Backend:** A FastAPI server containing mock inference pipelines for Skin, X-Ray, Brain MRI, and Retina.
- **Grad-CAM:** A simulated heatmap generation overlaying a red tint on the uploaded image to simulate how an AI highlights affected regions.
