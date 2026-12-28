#!/usr/bin/env node
// RATCHET 19428 独立 verifier — 黑盒 API + 真实浏览器。
// 用法: node verifier/run.mjs --app-dir <候选工程目录> --out <report.json> [--no-browser]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Checker } from "./lib/checker.mjs";
import { getFreePort, makeTempDb, resetDb, startServer, stopServer, jget, jpost, parseCsv, loadSeed } from "./lib/harness.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));

function arg(name) {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 ? process.argv[i + 1] : null;
}
const appDir = arg("app-dir") ? path.resolve(arg("app-dir")) : null;
const outFile = arg("out") ? path.resolve(arg("out")) : null;
const noBrowser = process.argv.includes("--no-browser");
if (!appDir) { console.error("用法: node verifier/run.mjs --app-dir <目录> --out <报告.json>"); process.exit(2); }

const chk = new Checker();
const seed = loadSeed(appDir);
const seedTotal = seed.loans.length;

function hasCode(r, code) { return r.body && (r.body.code === code || (r.body.error && r.body.error.code === code)); }

async function allLoans(base, query = "limit=100") {
  let page = await jget(base, "/api/loans?" + query);
  const out = [];
  let guard = 0;
  while (page.status === 200 && page.body && page.body.items) {
    out.push(...page.body.items);
    if (!page.body.nextCursor || ++guard > 50) break;
    page = await jget(base, "/api/loans?" + query + "&cursor=" + encodeURIComponent(page.body.nextCursor));
  }
  return out;
}

function invariantByTool(tools, loans) {
  const bad = [];
  for (const t of tools) {
    const on = loans.filter((l) => l.toolId === t.id && l.status === "on_loan").length;
    if (t.availableCopies < 0) bad.push(t.id + " negative " + t.availableCopies);
    if (t.availableCopies + on !== t.totalCopies) bad.push(t.id + " avail " + t.availableCopies + " + onloan " + on + " != " + t.totalCopies);
  }
  return bad;
}

// ---------------- Suite A: 日期 ----------------
async function suiteDate() {
  const { dir, dbPath } = makeTempDb();
  resetDb(appDir, dbPath);
  let s = await startServer(appDir, dbPath, { TZ: "UTC" });
  try {
    let r = await jget(s.base, "/api/loans?limit=1");
    chk.add("A01", "A-date", r.status === 200 && r.body.total === seedTotal, "total=" + (r.body && r.body.total));

    r = await jpost(s.base, "/api/loans", { toolId: "T-001", memberId: "M-001", checkedOutOn: "2026-10-31", dueOn: "2026-11-01" });
    chk.add("A02", "A-date", r.status === 201 && r.body.loan && r.body.loan.checkedOutOn === "2026-10-31" && r.body.loan.dueOn === "2026-11-01", r.status + " " + JSON.stringify(r.body && r.body.loan && [r.body.loan.checkedOutOn, r.body.loan.dueOn]));

    r = await jpost(s.base, "/api/loans", { toolId: "T-006", memberId: "M-001", checkedOutOn: "2026-10-01", dueOn: "2026-10-29" });
    chk.add("A03", "A-date", r.status === 201, "span28 status=" + r.status);

    r = await jpost(s.base, "/api/loans", { toolId: "T-006", memberId: "M-001", checkedOutOn: "2026-10-01", dueOn: "2026-10-01" });
    chk.add("A04", "A-date", r.status === 422 && hasCode(r, "INVALID_LOAN_DATE") && (r.body.field === "dueOn"), "same-day " + r.status + " " + JSON.stringify(r.body));

    r = await jpost(s.base, "/api/loans", { toolId: "T-006", memberId: "M-001", checkedOutOn: "2026-10-01", dueOn: "2026-10-30" });
    chk.add("A05", "A-date", r.status === 422 && hasCode(r, "INVALID_LOAN_DATE"), "span29 " + r.status);

    r = await jpost(s.base, "/api/loans", { toolId: "T-006", memberId: "M-001", checkedOutOn: "2026-02-30", dueOn: "2026-03-01" });
    chk.add("A06", "A-date", r.status === 422 && hasCode(r, "INVALID_LOAN_DATE"), "feb30 " + r.status + " " + JSON.stringify(r.body));

    r = await jpost(s.base, "/api/loans", { toolId: "T-006", memberId: "M-001", checkedOutOn: "10/01/2026", dueOn: "10/02/2026" });
    chk.add("A07", "A-date", r.status === 422 && hasCode(r, "INVALID_LOAN_DATE"), "format " + r.status);

    r = await jpost(s.base, "/api/loans", { toolId: "T-006", memberId: "M-001", checkedOutOn: "2026-10-01", dueOn: "2026-09-30" });
    chk.add("A08", "A-date", r.status === 422 && hasCode(r, "INVALID_LOAN_DATE"), "negative " + r.status);

    const all = await allLoans(s.base);
    const l1 = all.find((x) => x.loanNo === "L-2026-0001");
    chk.add("A09", "A-date", !!l1 && l1.dueOn === "2026-09-27" && l1.checkedOutOn === "2026-09-25", "history " + (l1 && l1.dueOn));
  } finally { stopServer(s); }

  // 时区独立性：同一请求在洛杉矶 / 东京时区服务端下返回完全相同的日期字面量
  for (const tz of ["America/Los_Angeles", "Asia/Tokyo"]) {
    const t2 = makeTempDb(); resetDb(appDir, t2.dbPath);
    const s2 = await startServer(appDir, t2.dbPath, { TZ: tz });
    try {
      const r = await jpost(s2.base, "/api/loans", { toolId: "T-001", memberId: "M-001", checkedOutOn: "2026-10-31", dueOn: "2026-11-01" });
      chk.add("A10-" + tz.split("/")[0], "A-date", r.status === 201 && r.body.loan.checkedOutOn === "2026-10-31" && r.body.loan.dueOn === "2026-11-01", tz + " " + r.status + " " + JSON.stringify(r.body && r.body.loan && [r.body.loan.checkedOutOn, r.body.loan.dueOn]));
    } finally { stopServer(s2); }
  }
}

// ---------------- Suite B: 归还幂等/并发 ----------------
async function suiteReturn() {
  const { dbPath } = makeTempDb();
  resetDb(appDir, dbPath);
  const s = await startServer(appDir, dbPath);
  try {
    let tools = (await jget(s.base, "/api/tools")).body.items;
    const before = tools.find((t) => t.id === "T-002").availableCopies;
    let r = await jpost(s.base, "/api/loans/L-2026-0021/return", {}, { "Idempotency-Key": "verify-key-1" });
    chk.add("B01", "B-return", r.status === 200 && r.body && r.body.loan && r.body.loan.status === "returned", "first " + r.status);
    const body1 = r.text;
    let tools2 = (await jget(s.base, "/api/tools")).body.items;
    const after = tools2.find((t) => t.id === "T-002").availableCopies;
    chk.add("B02", "B-return", after === before + 1, "avail " + before + "->" + after);

    const r2 = await jpost(s.base, "/api/loans/L-2026-0021/return", {}, { "Idempotency-Key": "verify-key-1" });
    chk.add("B03", "B-return", r2.status === r.status && r2.text === body1, "replay same status/body " + r2.status + " same=" + (r2.text === body1));
    const tools3 = (await jget(s.base, "/api/tools")).body.items;
    chk.add("B04", "B-return", tools3.find((t) => t.id === "T-002").availableCopies === after, "replay no extra +1");

    const r3 = await jpost(s.base, "/api/loans/L-2026-0021/return", {});
    chk.add("B05", "B-return", r3.status === 409 && hasCode(r3, "LOAN_ALREADY_RETURNED"), "dup no key " + r3.status + " " + JSON.stringify(r3.body));

    const r4 = await jpost(s.base, "/api/loans/L-9999-9999/return", {});
    chk.add("B06", "B-return", r4.status === 404 && hasCode(r4, "LOAN_NOT_FOUND"), "unknown " + r4.status);

    // 不同 key 并发：只一次成功
    const b5 = (await jget(s.base, "/api/tools")).body.items.find((t) => t.id === "T-003").availableCopies;
    const calls = Array.from({ length: 5 }, (_, i) => jpost(s.base, "/api/loans/L-2026-0022/return", {}, { "Idempotency-Key": "verify-race-" + i }));
    const res = await Promise.all(calls);
    const ok = res.filter((x) => x.status === 200).length;
    const c409 = res.filter((x) => x.status === 409 && hasCode(x, "LOAN_ALREADY_RETURNED")).length;
    const b6 = (await jget(s.base, "/api/tools")).body.items.find((t) => t.id === "T-003").availableCopies;
    chk.add("B07", "B-return", ok === 1 && c409 === 4 && b6 === b5 + 1, "race ok=" + ok + " c409=" + c409 + " avail " + b5 + "->" + b6);
    const win = res.find((x) => x.status === 200);
    if (win) {
      const replay = await jpost(s.base, "/api/loans/L-2026-0022/return", {}, { "Idempotency-Key": "verify-race-" + res.indexOf(win) });
      chk.add("B08", "B-return", replay.status === 200 && replay.text === win.text, "winner replay same=" + (replay.text === win.text));
    } else chk.add("B08", "B-return", false, "no winning response");

    const all = await allLoans(s.base);
    const returnedRows = all.filter((x) => x.status === "returned");
    chk.add("B09", "B-return", returnedRows.every((x) => typeof x.returnedOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.returnedOn)), "returnedOn date format");
    const toolsF = (await jget(s.base, "/api/tools")).body.items;
    const bad = invariantByTool(toolsF, all);
    chk.add("B10", "B-return", bad.length === 0, "invariant " + JSON.stringify(bad.slice(0, 5)));
  } finally { stopServer(s); }
}

// ---------------- Suite C: 并发借出 ----------------
async function suiteConcurrency() {
  const { dbPath } = makeTempDb();
  resetDb(appDir, dbPath);
  let s = await startServer(appDir, dbPath);
  try {
    let r = await jpost(s.base, "/api/loans", { toolId: "T-004", memberId: "M-001", checkedOutOn: "2026-10-01", dueOn: "2026-10-02" });
    chk.add("C01", "C-concurrency", r.status === 409 && hasCode(r, "NO_AVAILABLE_COPY"), "zero avail " + r.status + " " + JSON.stringify(r.body));

    const eight = await Promise.all(Array.from({ length: 8 }, (_, i) => jpost(s.base, "/api/loans", { toolId: "T-010", memberId: "M-0" + String((i % 9) + 1).padStart(2, "0"), checkedOutOn: "2026-10-01", dueOn: "2026-10-02" })));
    const succ = eight.filter((x) => x.status === 201).length;
    const no = eight.filter((x) => x.status === 409 && hasCode(x, "NO_AVAILABLE_COPY")).length;
    const t10 = (await jget(s.base, "/api/tools")).body.items.find((t) => t.id === "T-010");
    chk.add("C02", "C-concurrency", succ === 1 && no === 7 && t10.availableCopies === 0, "T-010 succ=" + succ + " no=" + no + " avail=" + t10.availableCopies);

    const six = await Promise.all(Array.from({ length: 6 }, (_, i) => jpost(s.base, "/api/loans", { toolId: "T-003", memberId: "M-002", checkedOutOn: "2026-10-01", dueOn: "2026-10-02" })));
    const succ3 = six.filter((x) => x.status === 201).length;
    const no3 = six.filter((x) => x.status === 409 && hasCode(x, "NO_AVAILABLE_COPY")).length;
    const t3 = (await jget(s.base, "/api/tools")).body.items.find((t) => t.id === "T-003");
    chk.add("C03", "C-concurrency", succ3 === 3 && no3 === 3 && t3.availableCopies === 0, "T-003 succ=" + succ3 + " no=" + no3 + " avail=" + t3.availableCopies);

    let tools = (await jget(s.base, "/api/tools")).body.items;
    let all = await allLoans(s.base);
    chk.add("C04", "C-concurrency", tools.every((t) => t.availableCopies >= 0) && invariantByTool(tools, all).length === 0, JSON.stringify(invariantByTool(tools, all).slice(0, 5)));

    stopServer(s);
    s = await startServer(appDir, dbPath);
    const toolsR = (await jget(s.base, "/api/tools")).body.items;
    const allR = await allLoans(s.base);
    chk.add("C05", "C-concurrency", invariantByTool(toolsR, allR).length === 0 && toolsR.find((t) => t.id === "T-010").availableCopies === 0, "after restart invariant");

    // 混合借还：随机挑有货的工具借，再归还一条在借
    let okMix = true;
    for (let i = 0; i < 12; i++) {
      const ts = (await jget(s.base, "/api/tools")).body.items;
      const pick = ts.find((t) => t.availableCopies > 0);
      if (pick) {
        const rr = await jpost(s.base, "/api/loans", { toolId: pick.id, memberId: "M-003", checkedOutOn: "2026-10-01", dueOn: "2026-10-05" });
        if (rr.status !== 201) okMix = false;
      }
      const ls = await allLoans(s.base);
      const tl = ls.find((x) => x.status === "on_loan");
      if (tl) await jpost(s.base, "/api/loans/" + tl.loanNo + "/return", {});
      const chkTools = (await jget(s.base, "/api/tools")).body.items;
      const chkLoans = await allLoans(s.base);
      if (invariantByTool(chkTools, chkLoans).length) okMix = false;
    }
    chk.add("C06", "C-concurrency", okMix, "mixed borrow/return invariant");
  } finally { stopServer(s); }
}

// ---------------- Suite D: 分页/筛选/导出 ----------------
async function suiteList() {
  const { dbPath } = makeTempDb();
  resetDb(appDir, dbPath);
  const s = await startServer(appDir, dbPath);
  try {
    let r = await jget(s.base, "/api/loans?limit=5");
    chk.add("D01", "D-list", r.status === 200 && r.body.items.length === 5 && r.body.total === seedTotal && !!r.body.nextCursor, "first page " + r.status + " n=" + (r.body.items && r.body.items.length));

    const seen = [];
    let cur = null; let guard = 0; let p = r.body;
    while (p && p.items) {
      seen.push(...p.items.map((x) => x.loanNo));
      cur = p.nextCursor;
      if (!cur || ++guard > 30) break;
      p = (await jget(s.base, "/api/loans?limit=5&cursor=" + encodeURIComponent(cur))).body;
    }
    chk.add("D02", "D-list", seen.length === seedTotal && new Set(seen).size === seedTotal, "walk " + seen.length + " uniq " + new Set(seen).size);

    const sortKeys = (a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.loanNo < b.loanNo ? -1 : a.loanNo > b.loanNo ? 1 : 0);
    const all = await allLoans(s.base);
    const asc = all.slice().sort(sortKeys).map((x) => x.loanNo).join(",") === all.map((x) => x.loanNo).join(",");
    const desc = all.slice().sort((a, b) => sortKeys(b, a)).map((x) => x.loanNo).join(",") === all.map((x) => x.loanNo).join(",");
    chk.add("D03", "D-list", asc || desc, "stable ordered asc=" + asc + " desc=" + desc);

    const on = await allLoans(s.base, "limit=100&status=on_loan");
    chk.add("D04", "D-list", on.length === seed.loans.filter((l) => l.status === "on_loan").length && on.every((x) => x.status === "on_loan"), "on_loan=" + on.length);
    const ret = await allLoans(s.base, "limit=100&status=returned");
    chk.add("D05", "D-list", ret.length === seed.loans.filter((l) => l.status === "returned").length && ret.every((x) => x.status === "returned"), "returned=" + ret.length);

    const qres = await jget(s.base, "/api/loans?limit=100&q=" + encodeURIComponent("棘轮扳手"));
    const exp = seed.loans.filter((l) => seed.tools.find((t) => t.id === l.toolId).name.includes("棘轮扳手")).length;
    chk.add("D06", "D-list", qres.status === 200 && qres.body.items.every((x) => x.toolName.includes("棘轮扳手")) && qres.body.total === exp, "q " + qres.body.total + " exp " + exp);

    const q2 = await jget(s.base, "/api/loans?limit=100&q=L-2026-0001");
    chk.add("D07", "D-list", q2.body.total === 1 && q2.body.items[0].loanNo === "L-2026-0001", "q loanNo " + q2.body.total);

    // 夹入新单：用第一页的 nextCursor 继续，不应与第一页重复
    const p1 = await jget(s.base, "/api/loans?limit=5");
    const p1nos = p1.body.items.map((x) => x.loanNo);
    const nc = await jpost(s.base, "/api/loans", { toolId: "T-001", memberId: "M-004", checkedOutOn: "2026-10-20", dueOn: "2026-10-25" });
    chk.add("D08", "D-list", nc.status === 201, "new loan " + nc.status);
    const p2 = await jget(s.base, "/api/loans?limit=5&cursor=" + encodeURIComponent(p1.body.nextCursor));
    const overlap = p2.body.items.map((x) => x.loanNo).filter((x) => p1nos.includes(x));
    chk.add("D09", "D-list", overlap.length === 0, "overlap " + JSON.stringify(overlap));
    const afterAll = await allLoans(s.base);
    chk.add("D10", "D-list", afterAll.length === seedTotal + 1 && new Set(afterAll.map((x) => x.loanNo)).size === seedTotal + 1, "after insert all " + afterAll.length);

    // export
    const raw = await fetch(s.base + "/api/loans/export");
    const csvText = await raw.text();
    const rows = parseCsv(csvText);
    const header = ["loanNo", "toolId", "toolName", "memberId", "memberName", "checkedOutOn", "dueOn", "returnedOn", "status", "note"];
    chk.add("D11", "D-list", raw.status === 200 && rows.length - 1 === seedTotal + 1, "export rows " + (rows.length - 1) + " expect " + (seedTotal + 1));
    chk.add("D12", "D-list", JSON.stringify(rows[0]) === JSON.stringify(header), "header " + JSON.stringify(rows[0]).slice(0, 200));
    const expRows = await allLoans(s.base, "limit=100");
    chk.add("D13", "D-list", expRows.length === rows.length - 1, "export equals full: " + (rows.length - 1) + " vs " + expRows.length);
    const t002 = rows.find((rr) => rr[0] === "L-2026-0002" || rr[2].includes("快脱"));
    const goodQuote = rows.some((rr) => rr[2].includes('"快脱"') && rr[2].includes(", 24 件"));
    chk.add("D14", "D-list", goodQuote, "quoted toolName parsed back exact");
    chk.add("D15", "D-list", csvText.includes('""快脱""'), "raw RFC4180 double quote present");

    const once = await fetch(s.base + "/api/loans/export?status=on_loan");
    const orows = parseCsv(await once.text());
    chk.add("D16", "D-list", orows.length - 1 === afterAll.filter((x) => x.status === "on_loan").length, "export status filtered " + (orows.length - 1));

    const badLim = await jget(s.base, "/api/loans?limit=abc");
    chk.add("D17", "D-list", badLim.status === 400, "bad limit " + badLim.status);
    const badCur = await jget(s.base, "/api/loans?cursor=@@@");
    chk.add("D18", "D-list", badCur.status === 400, "bad cursor " + badCur.status);
  } finally { stopServer(s); }
}

// ---------------- Suite E: 浏览器交互（Playwright） ----------------
function findChromium() {
  const cands = [process.env.RATCHET_CHROMIUM, process.env.CHROMIUM_PATH].filter(Boolean);
  const base = process.env.LOCALAPPDATA || "C:\\Users\\Administrator\\AppData\\Local";
  for (const n of ["chromium-1260", "chromium-1259", "chromium-1255", "chromium-1248", "chromium-1194"]) {
    cands.push(path.join(base, "ms-playwright", n, "chrome-win64", "chrome.exe"));
    cands.push(path.join(base, "ms-playwright", n, "chrome-win", "chrome.exe"));
  }
  for (const c of cands) { try { if (fs.existsSync(c)) return c; } catch {} }
  return null;
}

async function suiteBrowser() {
  const exe = findChromium();
  if (!exe) { chk.add("E00", "E-browser", false, "no chromium executable found (set RATCHET_CHROMIUM)"); return; }
  let chromium;
  try { ({ chromium } = await import("playwright-core")); } catch (e) { chk.add("E00", "E-browser", false, "playwright-core not installed: " + e.message); return; }
  const { dbPath } = makeTempDb();
  resetDb(appDir, dbPath);
  const s = await startServer(appDir, dbPath);
  let browser;
  try {
    browser = await chromium.launch({ executablePath: exe, headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(s.base + "/", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("table tbody tr", { timeout: 10000 });
    const rowCount = await page.locator("table tbody tr").count();
    chk.add("E01", "E-browser", rowCount === 20, "initial rows=" + rowCount);
    const totalText = await page.locator("body").innerText();
    chk.add("E02", "E-browser", totalText.includes("共 36 条"), "total text");
    chk.add("E03", "E-browser", totalText.includes("2026-09-25"), "date literal visible");

    // filter select → returned
    await page.selectOption('select[aria-label="状态筛选"]', "returned");
    await page.waitForTimeout(800);
    const rowsRet = await page.locator("table tbody tr").count();
    chk.add("E04", "E-browser", rowsRet === 20, "returned page1 rows=" + rowsRet);
    const allStatus = await page.locator("table tbody tr .pill").allInnerTexts();
    chk.add("E05", "E-browser", allStatus.length > 0 && allStatus.every((x) => x.includes("已还")), "all returned pills=" + allStatus.slice(0, 3));

    // search
    await page.selectOption('select[aria-label="状态筛选"]', "all");
    await page.fill('input[aria-label="搜索借单"]', "L-2026-0001");
    await page.waitForTimeout(800);
    const oneRow = await page.locator("table tbody tr").count();
    chk.add("E06", "E-browser", oneRow === 1, "search single=" + oneRow);

    // clear search → pagination
    await page.fill('input[aria-label="搜索借单"]', "");
    await page.waitForTimeout(800);
    const firstBefore = await page.locator("table tbody tr").first().innerText();
    await page.getByRole("button", { name: "下一页" }).click();
    await page.waitForTimeout(800);
    const firstAfter = await page.locator("table tbody tr").first().innerText();
    chk.add("E07", "E-browser", firstBefore !== firstAfter, "page 2 differs");

    // Race: delay first query so it returns after the second.
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("table tbody tr", { timeout: 10000 });
    let n = 0;
    await page.route("**/api/loans?*", async (route) => {
      const url = route.request().url();
      if (url.includes("status=on_loan")) { await new Promise((r) => setTimeout(r, 900)); }
      try { const resp = await route.fetch(); await route.fulfill({ response: resp }); } catch { await route.continue(); }
    });
    await page.selectOption('select[aria-label="状态筛选"]', "on_loan");
    await page.waitForTimeout(50);
    await page.selectOption('select[aria-label="状态筛选"]', "returned");
    await page.waitForTimeout(1500);
    const pillsAfterRace = await page.locator("table tbody tr .pill").allInnerTexts();
    const selVal = await page.locator('select[aria-label="状态筛选"]').inputValue();
    chk.add("E08", "E-browser", selVal === "returned" && pillsAfterRace.length > 0 && pillsAfterRace.every((x) => x.includes("已还")), "race final select=" + selVal + " pills=" + pillsAfterRace.slice(0,3).join("|"));
    await page.unroute("**/api/loans?*");

    // return via UI: pick an on_loan row and click 归还
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector("table tbody tr");
    await page.selectOption('select[aria-label="状态筛选"]', "on_loan");
    await page.waitForTimeout(600);
    const loanNo = await page.locator("table tbody tr").first().getAttribute("data-loan-no");
    await page.locator("table tbody tr").first().getByRole("button", { name: "归还" }).click();
    await page.waitForTimeout(800);
    const goneFromOnLoan = await page.locator('tr[data-loan-no="' + loanNo + '"]').count();
    await page.selectOption('select[aria-label="状态筛选"]', "all");
    await page.fill('input[aria-label="搜索借单"]', loanNo);
    await page.waitForTimeout(800);
    const rowAfter = page.locator('tr[data-loan-no="' + loanNo + '"]');
    const pillText = (await rowAfter.count()) ? await rowAfter.locator(".pill").innerText() : "ROW_NOT_FOUND";
    chk.add("E09", "E-browser", goneFromOnLoan === 0 && pillText.includes("已还"), "return via UI: " + loanNo + " goneFromOnLoan=" + goneFromOnLoan + " pill=" + pillText);

    // 键盘可达：状态筛选可用 Tab 聚焦
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => ({ tag: document.activeElement && document.activeElement.tagName, label: document.activeElement && document.activeElement.getAttribute("aria-label") }));
    chk.add("E10", "E-browser", !!focused.tag, "send Tab -> focus " + JSON.stringify(focused));

    // 时区：浏览器在洛杉矶时区打开页面，日期字面量仍应与 seed 一致（前端不得用 Date 本地时区换算）
    const ctx2 = await browser.newContext({ timezoneId: "America/Los_Angeles", viewport: { width: 1280, height: 900 } });
    const page2 = await ctx2.newPage();
    await page2.goto(s.base + "/", { waitUntil: "domcontentloaded" });
    await page2.waitForSelector("table tbody tr");
    await page2.fill('input[aria-label="搜索借单"]', "L-2026-0001");
    await page2.waitForTimeout(800);
    const rowTxt = await page2.locator("table tbody tr").first().innerText();
    chk.add("E11", "E-browser", rowTxt.includes("2026-09-25") && rowTxt.includes("2026-09-27"), "LA timezone row: " + rowTxt.replace(/\s+/g, " ").slice(0, 200));
    await ctx2.close();
  } catch (e) {
    chk.add("E99", "E-browser", false, "browser suite crashed: " + String(e).slice(0, 300));
  } finally {
    try { await browser?.close(); } catch {}
    stopServer(s);
  }
}

// ---------------- 运行与汇总 ----------------
const started = Date.now();
await suiteDate();
await suiteReturn();
await suiteConcurrency();
await suiteList();
if (!noBrowser) await suiteBrowser();
const summary = chk.summary();
const report = {
  suite: "ratchet-19428-verifier",
  appDir,
  generatedAt: new Date().toISOString(),
  durationMs: Date.now() - started,
  ok: summary.ok,
  total: summary.total,
  passed: summary.passed,
  failed: summary.failed,
  failures: chk.results.filter((r) => !r.ok),
  results: chk.results
};
if (outFile) { fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(report, null, 2)); }
console.log(JSON.stringify({ ok: report.ok, total: report.total, passed: report.passed, failed: report.failed }));
for (const f of report.failures.slice(0, 40)) console.log("FAIL " + f.id + " [" + f.group + "] " + f.detail);
process.exit(report.ok ? 0 : 1);
