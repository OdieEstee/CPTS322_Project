/*
 * server.js — starts the Express backend for Roommate Finder
 *
 * This file only wires things together. The routes live in:
 *   auth.js       POST /api/signup, /api/login, /api/logout  (+ requireAuth)
 *   details.js    GET/PUT /api/details        (My Details page)
 *   matching.js   /api/candidates, /api/swipes (Like / Dislike on Home)
 *   messaging.js  /api/matches/...            (inbox and chat)
 * and every database query lives in store.js.
 *
 * GET /api/health   Confirms the backend (and database) is running.
 *
 * In production (after "npm run build"), this server also sends the React
 * app from roommate-finder/dist, so the whole site runs from one address.
 * In development, Vite serves the app on port 5173 instead.
 */

import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool, checkDatabaseConnection, ensureTables } from "./db.js";
import { createPgStore } from "./store.js";
import { createAuthRouter } from "./auth.js";
import { createDetailsRouter } from "./details.js";
import { createMatchingRouter } from "./matching.js";
import { createMessagingRouter } from "./messaging.js";

const PORT = Number(process.env.PORT ?? 3001);
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const app = express();

// Allow the React dev server on any localhost port. Vite moves to 5174, 5175...
// when 5173 is busy, and a fixed origin would then make every request fail
// in the browser with "Failed to fetch".
app.use(cors({ origin: /^http:\/\/localhost:\d+$/ }));
app.use(express.json({ limit: "16kb" }));

const store = createPgStore(pool);
app.use(createAuthRouter(store));
app.use(createDetailsRouter(store));
app.use(createMatchingRouter(store));
app.use(createMessagingRouter(store));

// Reports whether the server is up AND can reach the database.
app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", service: "Roommate Finder backend", database: "ok" });
  } catch {
    res.status(503).json({
      status: "error",
      service: "Roommate Finder backend",
      database: "unreachable"
    });
  }
});

// Anything else under /api is a typo or an old route: answer in JSON.
app.use("/api", (_req, res) => {
  res.status(404).json({ message: "Not found." });
});

// The built React app, if there is one. Every other page address gets
// index.html, and React decides what to show.
if (fs.existsSync(path.join(DIST, "index.html"))) {
  app.use(express.static(DIST));
  app.get("/{*any}", (_req, res) => res.sendFile(path.join(DIST, "index.html")));
}

app.listen(PORT, (error) => {
  // Express 5 passes startup errors here instead of throwing them.
  if (error) {
    console.error(
      error.code === "EADDRINUSE"
        ? `Port ${PORT} is already in use. Another copy of the server is probably ` +
            `still running; stop it (Ctrl+C in its terminal) and try again.`
        : `Could not start the server: ${error.message}`
    );
    process.exit(1);
  }
  console.log(`Backend running at http://localhost:${PORT}`);
  checkDatabaseConnection().then(ensureTables);
});
