import { validateLoanDates, isValidDateLiteral } from "./date.mjs";

export class ApiError extends Error {
  constructor(status, code, message, field) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

export function loanView(row) {
  return {
    loanNo: row.loan_no,
    toolId: row.tool_id,
    toolName: row.tool_name,
    memberId: row.member_id,
    memberName: row.member_name,
    checkedOutOn: row.checked_out_on,
    dueOn: row.due_on,
    returnedOn: row.returned_on,
    status: row.status,
    note: row.note,
    createdAt: row.created_at
  };
}

const LOAN_SELECT = "SELECT l.loan_no, l.tool_id, t.name AS tool_name, l.member_id, m.name AS member_name, l.checked_out_on, l.due_on, l.returned_on, l.status, l.note, l.created_at FROM loans l JOIN tools t ON t.id = l.tool_id JOIN members m ON m.id = l.member_id";

function buildFilter(status, q) {
  const where = [];
  const args = [];
  if (status && status !== "all") {
    if (status !== "on_loan" && status !== "returned") throw new ApiError(400, "INVALID_STATUS", "status 只能是 on_loan 或 returned");
    where.push("l.status = ?"); args.push(status);
  }
  if (q && String(q).trim() !== "") {
    const needle = String(q).trim().toLowerCase();
    where.push("(instr(lower(l.loan_no), ?) > 0 OR instr(lower(t.name), ?) > 0 OR instr(lower(m.name), ?) > 0)");
    args.push(needle, needle, needle);
  }
  return { clause: where.length ? "WHERE " + where.join(" AND ") : "", args };
}

function parseLimit(raw) {
  if (raw === undefined || raw === null || raw === "") return 20;
  if (!/^\d+$/.test(String(raw))) throw new ApiError(400, "INVALID_LIMIT", "limit 必须是 1 到 100 的整数");
  const n = Number(raw);
  if (n < 1 || n > 100) throw new ApiError(400, "INVALID_LIMIT", "limit 必须是 1 到 100 的整数");
  return n;
}

function encodeCursor(row) {
  return Buffer.from(JSON.stringify([row.created_at, row.loan_no]), "utf8").toString("base64url");
}

function decodeCursor(cursor) {
  try {
    const parsed = JSON.parse(Buffer.from(String(cursor), "base64url").toString("utf8"));
    if (!Array.isArray(parsed) || parsed.length !== 2 || typeof parsed[0] !== "string" || typeof parsed[1] !== "string") throw new Error("shape");
    return { createdAt: parsed[0], loanNo: parsed[1] };
  } catch {
    throw new ApiError(400, "INVALID_CURSOR", "cursor 无效");
  }
}

export function listLoans(db, params) {
  const status = params.status === undefined ? "all" : String(params.status);
  const q = params.q === undefined ? "" : String(params.q);
  const limit = parseLimit(params.limit);
  const filter = buildFilter(status, q);
  const total = Number(db.prepare("SELECT COUNT(*) AS n FROM loans l JOIN tools t ON t.id = l.tool_id JOIN members m ON m.id = l.member_id " + filter.clause).get(...filter.args).n);

  const args = filter.args.slice();
  let cursorClause = "";
  if (params.cursor !== undefined && params.cursor !== null && params.cursor !== "") {
    const c = decodeCursor(params.cursor);
    cursorClause = (filter.clause ? " AND " : "WHERE ") + "(l.created_at > ? OR (l.created_at = ? AND l.loan_no > ?))";
    args.push(c.createdAt, c.createdAt, c.loanNo);
  }
  const sql = LOAN_SELECT + " " + filter.clause + cursorClause + " ORDER BY l.created_at ASC, l.loan_no ASC LIMIT ?";
  const rows = db.prepare(sql).all(...args, limit + 1);
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? encodeCursor(pageRows[pageRows.length - 1]) : null;
  return { items: pageRows.map(loanView), total, limit, nextCursor };
}

export function getLoanView(db, loanNo) {
  const row = db.prepare(LOAN_SELECT + " WHERE l.loan_no = ?").get(loanNo);
  return row ? loanView(row) : null;
}

function nextLoanNo(db) {
  const row = db.prepare("SELECT MAX(CAST(substr(loan_no, 8) AS INTEGER)) AS n FROM loans WHERE loan_no LIKE 'L-2026-%'").get();
  const n = Number(row && row.n ? row.n : 0) + 1;
  return "L-2026-" + String(n).padStart(4, "0");
}

export function createLoan(db, input) {
  const b = input || {};
  if (typeof b.toolId !== "string" || b.toolId === "") throw new ApiError(422, "VALIDATION_ERROR", "toolId 必填", "toolId");
  if (typeof b.memberId !== "string" || b.memberId === "") throw new ApiError(422, "VALIDATION_ERROR", "memberId 必填", "memberId");
  const dateCheck = validateLoanDates(b.checkedOutOn, b.dueOn);
  if (!dateCheck.ok) throw new ApiError(422, "INVALID_LOAN_DATE", dateCheck.message, dateCheck.field);
  const tool = db.prepare("SELECT * FROM tools WHERE id = ?").get(b.toolId);
  if (!tool) throw new ApiError(404, "TOOL_NOT_FOUND", "工具不存在");
  const member = db.prepare("SELECT * FROM members WHERE id = ?").get(b.memberId);
  if (!member) throw new ApiError(404, "MEMBER_NOT_FOUND", "会员不存在");

  db.exec("BEGIN IMMEDIATE");
  try {
    const cur = db.prepare("SELECT available_copies FROM tools WHERE id = ?").get(b.toolId);
    if (Number(cur.available_copies) <= 0) throw new ApiError(409, "NO_AVAILABLE_COPY", "该工具当前没有可借件");
    const upd = db.prepare("UPDATE tools SET available_copies = available_copies - 1 WHERE id = ? AND available_copies > 0").run(b.toolId);
    if (Number(upd.changes) !== 1) throw new ApiError(409, "NO_AVAILABLE_COPY", "该工具当前没有可借件");
    const loanNo = nextLoanNo(db);
    const createdAt = new Date().toISOString();
    db.prepare("INSERT INTO loans (loan_no, tool_id, member_id, checked_out_on, due_on, returned_on, status, note, created_at) VALUES (?, ?, ?, ?, ?, NULL, 'on_loan', ?, ?)").run(loanNo, b.toolId, b.memberId, b.checkedOutOn, b.dueOn, b.note === undefined ? "" : String(b.note), createdAt);
    db.exec("COMMIT");
    return getLoanView(db, loanNo);
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch {}
    throw e;
  }
}

export function returnLoan(db, loanNo, opts) {
  const o = opts || {};
  const key = o.idempotencyKey ? loanNo + "::" + o.idempotencyKey : null;
  if (key) {
    const rec = db.prepare("SELECT status_code, response_body FROM return_receipts WHERE idem_key = ?").get(key);
    if (rec) return { status: Number(rec.status_code), bodyText: rec.response_body, replay: true };
  }
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare(LOAN_SELECT + " WHERE l.loan_no = ?").get(loanNo);
    if (!row) throw new ApiError(404, "LOAN_NOT_FOUND", "借单不存在");
    if (row.status === "returned") throw new ApiError(409, "LOAN_ALREADY_RETURNED", "该借单已归还");
    let ret = o.returnedOn;
    if (ret === undefined || ret === null || ret === "") ret = new Date().toISOString().slice(0, 10);
    if (!isValidDateLiteral(ret)) throw new ApiError(422, "INVALID_RETURN_DATE", "归还日期须为真实存在的 YYYY-MM-DD 日历日期", "returnedOn");
    if (ret < row.checked_out_on) throw new ApiError(422, "INVALID_RETURN_DATE", "归还日期不能早于借出日期", "returnedOn");
    const upd = db.prepare("UPDATE loans SET status = 'returned', returned_on = ? WHERE loan_no = ? AND status = 'on_loan'").run(ret, loanNo);
    if (Number(upd.changes) !== 1) throw new ApiError(409, "LOAN_ALREADY_RETURNED", "该借单已归还");
    db.prepare("UPDATE tools SET available_copies = available_copies + 1 WHERE id = ?").run(row.tool_id);
    const bodyText = JSON.stringify({ loan: getLoanView(db, loanNo) });
    if (key) db.prepare("INSERT INTO return_receipts (idem_key, loan_no, status_code, response_body, created_at) VALUES (?, ?, ?, ?, ?)").run(key, loanNo, 200, bodyText, new Date().toISOString());
    db.exec("COMMIT");
    return { status: 200, bodyText, replay: false };
  } catch (e) {
    try { db.exec("ROLLBACK"); } catch {}
    throw e;
  }
}

export function exportLoans(db, params) {
  const status = params.status === undefined ? "all" : String(params.status);
  const q = params.q === undefined ? "" : String(params.q);
  const filter = buildFilter(status, q);
  const rows = db.prepare(LOAN_SELECT + " " + filter.clause + " ORDER BY l.created_at ASC, l.loan_no ASC").all(...filter.args).map(loanView);
  return rows;
}
