import { createApp } from "./app.mjs";
import { openDb } from "./db.mjs";

const port = Number(process.env.PORT || 3010);
const db = openDb();
const app = createApp(db);
const server = app.listen(port, "127.0.0.1", () => {
  const addr = server.address();
  process.stdout.write(JSON.stringify({ event: "listening", port: addr.port }) + "\n");
});
process.on("SIGTERM", () => server.close(() => process.exit(0)));
