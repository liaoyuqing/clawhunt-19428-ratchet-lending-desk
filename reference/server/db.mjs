import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const DEFAULT_DB_PATH = path.join(here, "..", "data", "ratchet.db");

export function openDb(dbPath = process.env.RATCHET_DB || DEFAULT_DB_PATH) {
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
}
