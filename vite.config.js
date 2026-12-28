import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  // Local development: run `npm run dev:api` (port 4000) next to `npm run dev`.
  server: { port: 5173, proxy: { "/api": "http://localhost:4000" } },
});
