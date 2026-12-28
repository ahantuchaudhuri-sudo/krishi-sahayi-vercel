// Runs the whole app on your own computer: the API plus the built website (after `npm run build`).
// On Vercel this file is not used - api/index.js serves the API and Vercel serves the website.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import app from "./app.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const server = express();

server.use(app);
if (existsSync(dist)) {
  server.use(express.static(dist));
  server.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

const port = Number(process.env.PORT) || 4000;
server.listen(port, () => console.log(`Krishi Sahayi running on http://localhost:${port}`));
