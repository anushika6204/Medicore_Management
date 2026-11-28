import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./app.js";

async function login(role = "receptionist") {
  const response = await request(app).post("/api/v1/auth/login").send({ role });
  return response.body.accessToken as string;
}

describe("MediCore API", () => {
  it("checks health", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
  });

  it("rejects unauthorized appointment access", async () => {
    const response = await request(app).get("/api/v1/appointments");
    expect(response.status).toBe(401);
  });

  it("creates an appointment", async () => {
    const token = await login();
    const response = await request(app)
      .post("/api/v1/appointments")
      .set("Authorization", `Bearer ${token}`)
      .send({ doctorId: "doctor-1", patientId: "patient-1", startsAt: "2027-01-15T09:00:00Z" });
    expect(response.status).toBe(201);
  });

  it("rejects an overlapping appointment", async () => {
    const token = await login();
    const payload = { doctorId: "doctor-conflict", patientId: "patient-1", startsAt: "2027-01-16T09:00:00Z" };
    await request(app).post("/api/v1/appointments").set("Authorization", `Bearer ${token}`).send(payload);
    const response = await request(app).post("/api/v1/appointments").set("Authorization", `Bearer ${token}`).send(payload);
    expect(response.status).toBe(409);
  });

  it("blocks a patient from another patient's record", async () => {
    const token = await login("patient");
    const response = await request(app)
      .post("/api/v1/appointments")
      .set("Authorization", `Bearer ${token}`)
      .send({ doctorId: "doctor-1", patientId: "patient-2", startsAt: "2027-01-17T09:00:00Z" });
    expect(response.status).toBe(403);
  });

  it("rejects overlapping time ranges", async () => {
    const token = await login();
    const payload = { doctorId: "doctor-range", patientId: "patient-1", startsAt: "2027-02-01T09:00:00Z" };
    await request(app).post("/api/v1/appointments").set("Authorization", `Bearer ${token}`).send(payload);
    const overlap = await request(app).post("/api/v1/appointments").set("Authorization", `Bearer ${token}`)
      .send({ ...payload, startsAt: "2027-02-01T09:20:00Z" });
    expect(overlap.status).toBe(409);
  });

  it("allows patient consent changes and blocks cross-patient consent", async () => {
    const token = await login("patient");
    const allowed = await request(app).post("/api/v1/consents").set("Authorization", `Bearer ${token}`)
      .send({ patientId: "patient-1", purpose: "treatment", granted: true });
    expect(allowed.status).toBe(201);
    const denied = await request(app).post("/api/v1/consents").set("Authorization", `Bearer ${token}`)
      .send({ patientId: "patient-2", purpose: "billing", granted: true });
    expect(denied.status).toBe(403);
  });
});
