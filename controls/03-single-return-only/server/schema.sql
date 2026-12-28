CREATE TABLE IF NOT EXISTS tools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  total_copies INTEGER NOT NULL CHECK (total_copies >= 0),
  available_copies INTEGER NOT NULL CHECK (available_copies >= 0)
);
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tier TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS loans (
  loan_no TEXT PRIMARY KEY,
  tool_id TEXT NOT NULL REFERENCES tools(id),
  member_id TEXT NOT NULL REFERENCES members(id),
  checked_out_on TEXT NOT NULL,
  due_on TEXT NOT NULL,
  returned_on TEXT,
  status TEXT NOT NULL CHECK (status IN ('on_loan', 'returned')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_loans_created_loan ON loans(created_at, loan_no);
CREATE TABLE IF NOT EXISTS return_receipts (
  idem_key TEXT PRIMARY KEY,
  loan_no TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  response_body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
