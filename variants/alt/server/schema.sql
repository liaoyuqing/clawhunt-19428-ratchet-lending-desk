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

CREATE TABLE IF NOT EXISTS stock_ledger (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  tool_id TEXT NOT NULL,
  delta INTEGER NOT NULL,
  loan_no TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS return_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_no TEXT NOT NULL,
  idem_key TEXT,
  status_code INTEGER NOT NULL,
  response_body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_return_events_loan ON return_events(loan_no);
CREATE UNIQUE INDEX IF NOT EXISTS idx_return_events_idem ON return_events(idem_key) WHERE idem_key IS NOT NULL;

CREATE TRIGGER IF NOT EXISTS trg_loan_insert_stock
AFTER INSERT ON loans
WHEN NEW.status = 'on_loan'
BEGIN
  UPDATE tools SET available_copies = available_copies - 1 WHERE id = NEW.tool_id;
  INSERT INTO stock_ledger (tool_id, delta, loan_no) VALUES (NEW.tool_id, -1, NEW.loan_no);
END;

CREATE TRIGGER IF NOT EXISTS trg_loan_return_stock
AFTER UPDATE OF status ON loans
WHEN NEW.status = 'returned' AND OLD.status = 'on_loan'
BEGIN
  UPDATE tools SET available_copies = available_copies + 1 WHERE id = NEW.tool_id;
  INSERT INTO stock_ledger (tool_id, delta, loan_no) VALUES (NEW.tool_id, 1, NEW.loan_no);
END;
