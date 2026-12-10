-- Add Super Admin approval metadata to the existing account tables.
-- Existing accounts are preserved and treated as approved; new registrations are PENDING.
ALTER TABLE users ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'APPROVED' CHECK (approval_status IN ('PENDING','APPROVED','REJECTED'));
ALTER TABLE users ADD COLUMN approved_by TEXT;
ALTER TABLE users ADD COLUMN approved_at TEXT;
ALTER TABLE users ADD COLUMN updated_at TEXT NOT NULL DEFAULT (datetime('now'));
CREATE INDEX IF NOT EXISTS idx_users_approval ON users(approval_status,created_at);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS credit_applications (
 id TEXT PRIMARY KEY,
 reference_no TEXT NOT NULL UNIQUE,
 applicant_type TEXT NOT NULL CHECK (applicant_type IN ('INDIVIDUAL','JURISTIC')),
 applicant_name TEXT NOT NULL,
 requested_limit INTEGER NOT NULL CHECK (requested_limit > 0),
 channel TEXT NOT NULL CHECK (channel IN ('ONLINE','SALES')),
 status TEXT NOT NULL DEFAULT 'RECEIVED',
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_credit_applications_status ON credit_applications(status);
CREATE INDEX IF NOT EXISTS idx_credit_applications_created_at ON credit_applications(created_at);
