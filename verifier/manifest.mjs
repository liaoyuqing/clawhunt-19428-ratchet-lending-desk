#!/usr/bin/env node
// 题目包完整性清单：核对四类入口、种子与摘要，写 evidence/manifest.json。
// 用法: node verifier/manifest.mjs [--root <题包根>] [--out <json>]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const i = process.argv.indexOf("--root");
const root = i >= 0 ? path.resolve(process.argv[i + 1]) : path.dirname(here);
const oi = process.argv.indexOf("--out");
const out = oi >= 0 ? path.resolve(process.argv[oi + 1]) : path.join(root, "evidence", "manifest.json");

const required = [
  "TASK.md", "rubric.md", "BUGS/01-due-date-drift.md", "BUGS/02-return-miscount.md",
  "BUGS/03-last-copy-oversell.md", "BUGS/04-filter-stale-export-page.md",
  "workspace/package.json", "workspace/package-lock.json", "workspace/data/seed.json",
  "reference/package.json", "reference/package-lock.json", "reference/data/seed.json",
  "verifier/run.mjs", "verifier/lib/harness.mjs", "verifier/lib/checker.mjs", "verifier/README.md",
  "variants/alt/package.json", "controls/01-frontend-date-only/CONTROL.md",
  "controls/02-serial-ok-concurrency/CONTROL.md", "controls/03-single-return-only/CONTROL.md",
  "controls/04-seed-hardcoded/CONTROL.md", "PROVENANCE.md", "PROVENANCE.csv", "LICENSE", "THIRD_PARTY_NOTICES.md",
  "evidence/verify-reference.json", "evidence/verify-alt.json", "evidence/verify-workspace-baseline.json",
  "docs/wireframe-ratchet-counter.svg"
];
const missing = required.filter((f) => !fs.existsSync(path.join(root, f)));
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(path.join(root, f))).digest("hex");
const seedHash = sha("workspace/data/seed.json");
const refSeedHash = sha("reference/data/seed.json");
const data = JSON.parse(fs.readFileSync(path.join(root, "workspace/data/seed.json"), "utf8"));
const seedDigest = crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
const manifest = {
  suite: "ratchet-19428-package-manifest",
  root: ".",
  generatedAt: new Date().toISOString(),
  entries: required.map((f) => ({ path: f, bytes: fs.statSync(path.join(root, f)).size, sha256: sha(f) })),
  seed: { file: "workspace/data/seed.json", sha256: seedHash, digest: seedDigest, tools: data.tools.length, members: data.members.length, loans: data.loans.length, referenceSeedSha256: refSeedHash },
  checks: { missing: missing.length, seedSame: seedHash === refSeedHash, seedDigest },
  ok: missing.length === 0 && seedHash === refSeedHash
};
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ ok: manifest.ok, missing: missing.length, entries: required.length, seedDigest }));
process.exit(manifest.ok ? 0 : 1);
