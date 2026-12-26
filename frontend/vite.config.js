import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev, /api and /health go to the FastAPI server. In production FastAPI serves dist/.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:8000",
      "/health": "http://localhost:8000",
    },
  },
});
