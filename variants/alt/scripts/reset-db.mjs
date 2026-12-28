import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const dbPath = process.env.RATCHET_DB || path.join(root, "data", "ratchet.db");
const schema = fs.readFileSync(path.join(root, "server", "schema.sql"), "utf8");
const seed = JSON.parse(fs.readFileSync(path.join(root, "data", "seed.json"), "utf8"));

for (const suffix of ["", "-wal", "-shm"]) { try { fs.unlinkSync(dbPath + suffix); } catch {} }
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec(schema);
const insTool = db.prepare("INSERT INTO tools (id, name, category, location, total_copies, available_copies) VALUES (?, ?, ?, ?, ?, ?)");
for (const t of seed.tools) insTool.run(t.id, t.name, t.category, t.location, t.totalCopies, t.totalCopies); // 触发器按在借单逐条扣减
const insMember = db.prepare("INSERT INTO members (id, name, tier) VALUES (?, ?, ?)");
for (const m of seed.members) insMember.run(m.id, m.name, m.tier);
const insLoan = db.prepare("INSERT INTO loans (loan_no, tool_id, member_id, checked_out_on, due_on, returned_on, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
for (const l of seed.loans) insLoan.run(l.loanNo, l.toolId, l.memberId, l.checkedOutOn, l.dueOn, l.returnedOn, l.status, l.note || "", l.createdAt);
db.close();
console.log(JSON.stringify({ reset: true, db: dbPath, tools: seed.tools.length, members: seed.members.length, loans: seed.loans.length }));
