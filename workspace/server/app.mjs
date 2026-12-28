import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ApiError, listLoans, createLoan, returnLoan, exportLoans } from "./repo.mjs";
import { toCsv } from "./csv.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp(db) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (req, res) => res.json({ ok: true }));

  app.get("/api/tools", (req, res) => {
    const rows = db.prepare("SELECT id, name, category, location, total_copies, available_copies FROM tools ORDER BY id").all();
    res.json({ items: rows.map((r) => ({ id: r.id, name: r.name, category: r.category, location: r.location, totalCopies: Number(r.total_copies), availableCopies: Number(r.available_copies) })) });
  });

  app.get("/api/members", (req, res) => {
    const rows = db.prepare("SELECT id, name, tier FROM members ORDER BY id").all();
    res.json({ items: rows.map((r) => ({ id: r.id, name: r.name, tier: r.tier })) });
  });

  app.get("/api/loans/export", (req, res) => {
    const rows = exportLoans(db, { status: req.query.status, q: req.query.q });
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="loans-export.csv"');
    res.status(200).send(toCsv(rows));
  });

  app.get("/api/loans", (req, res) => {
    const out = listLoans(db, { status: req.query.status, q: req.query.q, limit: req.query.limit, cursor: req.query.cursor });
    res.json(out);
  });

  app.post("/api/loans", async (req, res, next) => {
    try { const loan = await createLoan(db, req.body || {}); res.status(201).json({ loan }); } catch (e) { next(e); }
  });

  app.post("/api/loans/:loanNo/return", async (req, res, next) => {
    try {
      const out = await returnLoan(db, req.params.loanNo, { returnedOn: req.body && req.body.returnedOn, idempotencyKey: req.get("Idempotency-Key") || null });
      res.status(out.status); res.type("application/json"); res.send(out.bodyText);
    } catch (e) { next(e); }
  });

  const dist = path.join(here, "..", "dist");
  app.use(express.static(dist));
  app.get("*", (req, res, next) => { if (req.path.startsWith("/api/")) return next(); res.sendFile(path.join(dist, "index.html")); });

  app.use((err, req, res, next) => {
    if (err instanceof ApiError) return res.status(err.status).json({ code: err.code, message: err.message, field: err.field });
    console.error(err);
    res.status(500).json({ code: "INTERNAL_ERROR", message: "服务器内部错误" });
  });
  return app;
}
