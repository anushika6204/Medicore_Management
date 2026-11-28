from datetime import datetime
from fastapi import FastAPI, Query
from pydantic import BaseModel, Field

app = FastAPI(title="MediCore Analytics", version="1.0.0")

class Appointment(BaseModel):
    starts_at: datetime
    completed_at: datetime | None = None
    status: str

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/api/v1/analytics/appointment-utilization")
def appointment_utilization(
    completed: int = Query(ge=0, default=72),
    scheduled: int = Query(ge=0, default=80),
):
    return {
        "completed": completed,
        "scheduled": scheduled,
        "utilization_percent": round(completed / scheduled * 100, 2) if scheduled else 0,
    }

@app.get("/api/v1/analytics/wait-time")
def wait_time(minutes: list[int] = Query(default=[12, 18, 9, 21, 15])):
    if not minutes:
        raise ValueError("minutes must not be empty")
    cleaned = [value for value in minutes if value >= 0]
    return {"average_minutes": round(sum(cleaned) / len(cleaned), 2), "sample_count": len(cleaned)}

@app.get("/api/v1/analytics/lab-turnaround")
def lab_turnaround(hours: list[float] = Query(default=[2.1, 3.4, 1.8])):
    cleaned = [value for value in hours if value >= 0]
    return {"average_hours": round(sum(cleaned) / len(cleaned), 2), "sample_count": len(cleaned)}
