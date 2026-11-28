CREATE TABLE providers (
  id UUID PRIMARY KEY,
  department_id UUID REFERENCES departments(id),
  given_name TEXT NOT NULL,
  family_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('doctor', 'nurse', 'lab'))
);

CREATE TABLE appointments (
  id UUID PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES patients(id),
  doctor_id UUID NOT NULL REFERENCES providers(id),
  starts_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_doctor_appointment UNIQUE (doctor_id, starts_at)
);

CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_status ON appointments(status);

CREATE TABLE encounters (
  id UUID PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES patients(id),
  appointment_id UUID UNIQUE REFERENCES appointments(id),
  provider_id UUID NOT NULL REFERENCES providers(id),
  status TEXT NOT NULL CHECK (status IN ('planned', 'in_progress', 'completed', 'cancelled')),
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ
);

CREATE TABLE diagnoses (
  id UUID PRIMARY KEY,
  encounter_id UUID NOT NULL REFERENCES encounters(id),
  code TEXT NOT NULL,
  display TEXT NOT NULL
);

CREATE TABLE medication_orders (
  id UUID PRIMARY KEY,
  encounter_id UUID NOT NULL REFERENCES encounters(id),
  medication TEXT NOT NULL,
  dosage TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'completed', 'cancelled'))
);

CREATE TABLE lab_orders (
  id UUID PRIMARY KEY,
  encounter_id UUID NOT NULL REFERENCES encounters(id),
  test_code TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ordered', 'collected', 'in_progress', 'final', 'cancelled')),
  ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE lab_results (
  id UUID PRIMARY KEY,
  lab_order_id UUID UNIQUE NOT NULL REFERENCES lab_orders(id),
  value NUMERIC,
  unit TEXT,
  abnormal BOOLEAN NOT NULL DEFAULT FALSE,
  resulted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoices (
  id UUID PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES patients(id),
  encounter_id UUID REFERENCES encounters(id),
  amount_cents BIGINT NOT NULL CHECK (amount_cents >= 0),
  status TEXT NOT NULL CHECK (status IN ('draft', 'issued', 'paid', 'void'))
);

CREATE TABLE consents (
  id UUID PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES patients(id),
  purpose TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  outcome TEXT NOT NULL,
  request_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
