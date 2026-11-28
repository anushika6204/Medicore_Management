# MediCore

MediCore is a synthetic hospital operations platform using Next.js, Express, PostgreSQL,
and FastAPI. It demonstrates role-based clinical workflows, appointment conflict prevention,
consent-aware record access, and operational analytics.

## Architecture

- `apps/web`: Next.js App Router UI
- `apps/api`: Express REST API and authentication boundary
- `apps/analytics`: FastAPI reporting service
- `db/migrations`: PostgreSQL schema migrations
- `docker-compose.yml`: local environment

The Express API owns operational records and authorization decisions. FastAPI owns derived
analytics and never generates diagnoses or treatment recommendations.

## Local setup

Prerequisites: Node.js 22+, Python 3.13+, and Docker Desktop.

```powershell
Copy-Item .env.example .env
npm install
npm install --workspace apps/api
pip install fastapi uvicorn pytest httpx
docker compose up --build
```

Run services without Docker:

```powershell
npm run dev -w apps/api
npm run web
cd apps/analytics
uvicorn main:app --reload --port 8000
```

## Tests

```powershell
npm test
cd apps/analytics
pytest -q
```

## Database

Apply migrations in filename order. The schema includes patients, providers, departments,
appointments, encounters, diagnoses, medication and lab orders, invoices, consents, and
audit records. Appointment uniqueness is enforced by `(doctor_id, starts_at)`.

## API

Login with a demo role:

```powershell
curl.exe -X POST http://localhost:4000/api/v1/auth/login -H "Content-Type: application/json" -d '{\"role\":\"receptionist\"}'
```

Use the returned bearer token for `/api/v1/appointments`. `/health` and `/ready` are public
health endpoints.

## Security

Use synthetic data only. JWT secrets must be replaced outside development. Clinical resource
authorization belongs in the API; frontend role controls are not security boundaries.

## Known demonstration boundaries

The Express service currently provides secure in-memory demo workflows and does not yet
persist records through PostgreSQL. It is suitable for local assessment and API demonstrations;
the PostgreSQL migrations define the target system-of-record schema. Replace demo JWT issuance
and in-memory stores before processing real or persistent clinical data.
