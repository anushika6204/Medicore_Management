import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import jwt from "jsonwebtoken";
import { z } from "zod";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? true }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("combined"));

type Role = "patient" | "receptionist" | "doctor" | "nurse" | "lab" | "billing" | "admin";
type User = { sub: string; role: Role; patientId?: string };

declare global {
  namespace Express {
    interface Request {
      user?: User;
      requestId?: string;
    }
  }
}

const appointments = new Map<string, { id: string; doctorId: string; patientId: string; startsAt: string; status: string }>();
let nextAppointmentId = 1;
const auditEntries: Array<{ id: string; actorId: string; action: string; resourceType: string; resourceId: string; outcome: string; requestId?: string }> = [];
let auditSequence = 1;

function audit(req: express.Request, action: string, resourceType: string, resourceId: string, outcome: string) {
  auditEntries.push({
    id: `audit-${auditSequence++}`,
    actorId: req.user?.sub ?? "anonymous",
    action,
    resourceType,
    resourceId,
    outcome,
    requestId: req.requestId,
  });
}

function forbidden(res: express.Response, req: express.Request, message: string) {
  const resourceId = typeof req.params.id === "string" ? req.params.id : "unknown";
  audit(req, "authorization_denied", "record", resourceId, "denied");
  return res.status(403).json({ error: { code: "FORBIDDEN", message, requestId: req.requestId } });
}

app.use((req, _res, next) => {
  req.requestId = req.header("x-request-id") ?? crypto.randomUUID();
  next();
});

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.get("/ready", (_req, res) => res.json({ status: "ready", database: "synthetic-ready" }));
app.get("/api/v1/openapi.json", (_req, res) => res.json({
  openapi: "3.1.0",
  info: { title: "MediCore API", version: "1.0.0" },
  paths: {
    "/api/v1/auth/login": { post: { summary: "Create a demo access token" } },
    "/api/v1/appointments": { get: { summary: "List authorized appointments" }, post: { summary: "Create an appointment" } },
    "/api/v1/consents": { get: { summary: "List patient consents" }, post: { summary: "Change consent" } },
  },
}));

app.post("/api/v1/auth/login", (req, res) => {
  const body = z.object({
    role: z.enum(["patient", "receptionist", "doctor", "nurse", "lab", "billing", "admin"])
  }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Valid role required", details: body.error.issues } });
  const secret = process.env.JWT_SECRET ?? "development-only-secret";
  const role = body.data.role;
  const token = jwt.sign({ sub: `demo-${role}`, role, patientId: role === "patient" ? "patient-1" : undefined }, secret, { expiresIn: "15m" });
  return res.json({ accessToken: token, refreshToken: "development-refresh-token", role, expiresIn: 900 });
});

function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const auth = req.header("authorization");
  if (!auth?.startsWith("Bearer ")) return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Bearer token required", requestId: req.requestId } });
  try {
    req.user = jwt.verify(auth.slice(7), process.env.JWT_SECRET ?? "development-only-secret") as User;
    next();
  } catch {
    res.status(401).json({ error: { code: "INVALID_TOKEN", message: "Token is invalid or expired", requestId: req.requestId } });
  }
}

app.use("/api/v1", authenticate);

const appointmentSchema = z.object({
  doctorId: z.string().min(1),
  patientId: z.string().min(1),
  startsAt: z.iso.datetime(),
});

app.post("/api/v1/appointments", (req, res) => {
  if (!["receptionist", "doctor", "admin", "patient"].includes(req.user!.role)) {
    return forbidden(res, req, "Appointment creation is not permitted");
  }
  if (req.user!.role === "patient" && req.body.patientId !== req.user!.patientId) {
    return res.status(403).json({ error: { code: "CONSENT_OR_RECORD_SCOPE", message: "Cannot access another patient's record" } });
  }
  const parsed = appointmentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Invalid appointment", details: parsed.error.issues } });
  const start = Date.parse(parsed.data.startsAt);
  if (!Number.isFinite(start)) {
    return res.status(400).json({ error: { code: "INVALID_INPUT", message: "startsAt must be a valid ISO 8601 timestamp", requestId: req.requestId } });
  }
  const durationMinutes = 30;
  const conflict = [...appointments.values()].find((a) => {
    if (a.doctorId !== parsed.data.doctorId || a.status === "cancelled") return false;
    const existingStart = Date.parse(a.startsAt);
    return existingStart < start + durationMinutes * 60_000 && start < existingStart + durationMinutes * 60_000;
  });
  if (conflict) return res.status(409).json({ error: { code: "APPOINTMENT_CONFLICT", message: "Doctor already has an appointment at this time", requestId: req.requestId } });
  const appointment = { id: `apt-${nextAppointmentId++}`, ...parsed.data, status: "scheduled" };
  appointments.set(appointment.id, appointment);
  audit(req, "appointment_create", "appointment", appointment.id, "success");
  res.status(201).location(`/api/v1/appointments/${appointment.id}`).json(appointment);
});

app.get("/api/v1/appointments", (req, res) => {
  const allowed = ["receptionist", "doctor", "nurse", "admin"].includes(req.user!.role);
  const data = [...appointments.values()].filter((a) =>
    allowed || (req.user!.role === "patient" && a.patientId === req.user!.patientId)
  );
  res.json({ data, page: 1, pageSize: 20, total: data.length });
});

app.get("/api/v1/appointments/:id", (req, res) => {
  const appointment = appointments.get(req.params.id);
  if (!appointment) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Appointment not found", requestId: req.requestId } });
  if (!["receptionist", "doctor", "nurse", "admin"].includes(req.user!.role) &&
      !(req.user!.role === "patient" && appointment.patientId === req.user!.patientId)) {
    return forbidden(res, req, "Cannot access this appointment");
  }
  audit(req, "appointment_read", "appointment", appointment.id, "success");
  res.json(appointment);
});

app.post("/api/v1/appointments/:id/cancel", (req, res) => {
  if (!["receptionist", "doctor", "admin", "patient"].includes(req.user!.role)) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Cancellation is not permitted" } });
  }
  const appointment = appointments.get(req.params.id);
  if (!appointment) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Appointment not found" } });
  if (req.user!.role === "patient" && appointment.patientId !== req.user!.patientId) {
    return res.status(403).json({ error: { code: "CONSENT_OR_RECORD_SCOPE", message: "Cannot access another patient's record" } });
  }
  appointment.status = "cancelled";
  audit(req, "appointment_cancel", "appointment", appointment.id, "success");
  res.json(appointment);
});

const consentSchema = z.object({
  patientId: z.string().min(1),
  purpose: z.enum(["treatment", "billing", "research", "fhir_exchange"]),
  granted: z.boolean(),
});
const consents = new Map<string, { id: string; patientId: string; purpose: string; granted: boolean; updatedAt: string }>();
let consentSequence = 1;

app.post("/api/v1/consents", (req, res) => {
  if (!["patient", "admin", "doctor"].includes(req.user!.role)) return forbidden(res, req, "Consent changes are not permitted");
  if (req.user!.role === "patient" && req.body.patientId !== req.user!.patientId) return forbidden(res, req, "Cannot change another patient's consent");
  const parsed = consentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: { code: "INVALID_INPUT", message: "Invalid consent", details: parsed.error.issues, requestId: req.requestId } });
  const key = `${parsed.data.patientId}:${parsed.data.purpose}`;
  const existing = consents.get(key);
  const consent = { id: existing?.id ?? `consent-${consentSequence++}`, ...parsed.data, updatedAt: new Date().toISOString() };
  consents.set(key, consent);
  audit(req, "consent_change", "consent", consent.id, "success");
  res.status(existing ? 200 : 201).json(consent);
});

app.get("/api/v1/consents", (req, res) => {
  const data = [...consents.values()].filter((consent) =>
    ["admin", "doctor", "nurse", "billing"].includes(req.user!.role) ||
    (req.user!.role === "patient" && consent.patientId === req.user!.patientId)
  );
  res.json({ data, page: 1, pageSize: 20, total: data.length });
});

app.get("/api/v1/audit", (req, res) => {
  if (req.user?.role !== "admin") return forbidden(res, req, "Audit records require administrator access");
  res.json({ data: auditEntries, page: 1, pageSize: 100, total: auditEntries.length });
});

app.use((_req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } }));

app.use((error: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : "Unexpected server error";
  console.error(JSON.stringify({ event: "request_failed", requestId: req.requestId, message }));
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred", requestId: req.requestId } });
});
