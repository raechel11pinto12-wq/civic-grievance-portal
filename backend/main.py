import random
import sqlite3
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from ai_triage import analyze_complaint

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

conn = sqlite3.connect("grievances.db", check_same_thread=False)
conn.row_factory = sqlite3.Row
conn.execute("""
    CREATE TABLE IF NOT EXISTS complaints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tracking_id TEXT UNIQUE,
        description TEXT,
        formal_summary TEXT,
        department TEXT,
        severity TEXT,
        latitude REAL,
        longitude REAL,
        status TEXT DEFAULT 'Submitted'
    )
""")
conn.commit()


class ComplaintCreate(BaseModel):
    description: str
    latitude: float = 19.076
    longitude: float = 72.8777


@app.get("/")
def health_check():
    return {"status": "Backend is running!"}


@app.post("/api/complaints")
def create_complaint(payload: ComplaintCreate):
    triage = analyze_complaint(payload.description)
    if not triage.get("is_valid", True):
        raise HTTPException(
            status_code=400,
            detail=triage.get("rejection_reason") or "Invalid complaint",
        )

    tracking_id = f"GRV-{random.randint(1000, 9999)}"
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO complaints (
            tracking_id, description, formal_summary, department,
            severity, latitude, longitude, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Submitted')
        """,
        (
            tracking_id,
            payload.description,
            triage.get("formal_summary", payload.description),
            triage.get("department", "General"),
            triage.get("severity", "Medium"),
            payload.latitude,
            payload.longitude,
        ),
    )
    conn.commit()

    return {
        "tracking_id": tracking_id,
        "description": payload.description,
        "formal_summary": triage.get("formal_summary", payload.description),
        "department": triage.get("department", "General"),
        "severity": triage.get("severity", "Medium"),
        "latitude": payload.latitude,
        "longitude": payload.longitude,
        "status": "Submitted",
        "is_vague": triage.get("is_vague", False),
        "missing_prompt": triage.get("missing_prompt", ""),
    }


@app.get("/api/complaints")
def list_complaints():
    rows = conn.execute("SELECT * FROM complaints ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]
