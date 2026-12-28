import { execFileSync, spawn } from "node:child_process";
import net from "node:net";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
  });
}

export function makeTempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ratchet-verify-"));
  return { dir, dbPath: path.join(dir, "ratchet.db") };
}

export function resetDb(appDir, dbPath) {
  const out = execFileSync(process.execPath, ["scripts/reset-db.mjs"], {
    cwd: appDir,
    env: { ...process.env, RATCHET_DB: dbPath },
    encoding: "utf8",
    timeout: 60000
  });
  return out;
}

export async function startServer(appDir, dbPath, opts = {}) {
  const port = await getFreePort();
  const child = spawn(process.execPath, ["server/main.mjs"], {
    cwd: appDir,
    env: { ...process.env, PORT: String(port), RATCHET_DB: dbPath, TZ: opts.TZ || "UTC" },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  const base = "http://127.0.0.1:" + port;
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error("server exited early: " + log.slice(0, 1000));
    try {
      const r = await fetch(base + "/api/health");
      if (r.ok) return { child, base, port, getLog: () => log };
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  child.kill();
  throw new Error("server did not become healthy: " + log.slice(0, 1000));
}

export function stopServer(s) {
  try { s.child.kill(); } catch {}
}

export async function jget(base, p) {
  const r = await fetch(base + p);
  let body = null; const text = await r.text();
  try { body = JSON.parse(text); } catch {}
  return { status: r.status, body, text, headers: r.headers };
}

export async function jpost(base, p, payload, headers = {}) {
  const r = await fetch(base + p, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(payload ?? {}) });
  const text = await r.text();
  let body = null; try { body = JSON.parse(text); } catch {}
  return { status: r.status, body, text, headers: r.headers };
}

export function parseCsv(text) {
  const rows = []; let row = []; let cell = ""; let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; }
      else cell += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (ch !== "\r") cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.length > 1 || (r.length === 1 && r[0] !== ""));
}

export function loadSeed(appDir) {
  return JSON.parse(fs.readFileSync(path.join(appDir, "data", "seed.json"), "utf8"));
}
