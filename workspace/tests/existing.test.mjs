import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function waitFor(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url); if (r.ok) return true; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("server did not start: " + url);
}

test("既有回归：服务能启动，目录与会员接口可用", async () => {
  const db = path.join(os.tmpdir(), "ratchet-existing-" + Date.now() + ".db");
  execFileSync(process.execPath, ["scripts/reset-db.mjs"], { cwd: ROOT, env: { ...process.env, RATCHET_DB: db }, stdio: "ignore" });
  const port = 3900 + Math.floor(Math.random() * 500);
  const child = spawn(process.execPath, ["server/main.mjs"], { cwd: ROOT, env: { ...process.env, PORT: String(port), RATCHET_DB: db }, stdio: "ignore" });
  try {
    await waitFor("http://127.0.0.1:" + port + "/api/health");
    const tools = await (await fetch("http://127.0.0.1:" + port + "/api/tools")).json();
    assert.equal(tools.items.length, 10);
    const members = await (await fetch("http://127.0.0.1:" + port + "/api/members")).json();
    assert.equal(members.items.length, 16);
    const loans = await (await fetch("http://127.0.0.1:" + port + "/api/loans?limit=10")).json();
    assert.equal(loans.total, 36);
    assert.equal(loans.items.length, 10);
  } finally { child.kill(); }
});

test("既有回归：工具字段总数与可借数存在", async () => {
  const db = path.join(os.tmpdir(), "ratchet-existing2-" + Date.now() + ".db");
  execFileSync(process.execPath, ["scripts/reset-db.mjs"], { cwd: ROOT, env: { ...process.env, RATCHET_DB: db }, stdio: "ignore" });
  const { DatabaseSync } = await import("node:sqlite");
  const d = new DatabaseSync(db);
  const row = d.prepare("SELECT COUNT(*) AS n FROM loans WHERE status = 'on_loan'").get();
  assert.equal(Number(row.n), 13);
  d.close();
});
