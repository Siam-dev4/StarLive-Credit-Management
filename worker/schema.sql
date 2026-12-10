PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 display_name TEXT NOT NULL,
 role TEXT NOT NULL CHECK (role IN ('customer','accounting','sales','executive','superadmin')),
 password_salt TEXT NOT NULL,
 password_hash TEXT NOT NULL,
 active INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0,1)),
 approval_status TEXT NOT NULL DEFAULT 'APPROVED' CHECK (approval_status IN ('PENDING','APPROVED','REJECTED')),
 approved_by TEXT,
 approved_at TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now')),
 updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_approval ON users(approval_status,created_at);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

CREATE TABLE IF NOT EXISTS auth_sessions (
 token_hash TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id);

CREATE TABLE IF NOT EXISTS audit_logs (
 id TEXT PRIMARY KEY,
 actor_user_id TEXT,
 action TEXT NOT NULL,
 target_type TEXT NOT NULL,
 target_id TEXT,
 details TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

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
