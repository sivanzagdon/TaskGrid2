import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const apiTarget = process.env.VITE_API_URL ?? "http://localhost:4000";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/auth": {
        target: apiTarget,
        changeOrigin: true
      },
      "/protected": {
        target: apiTarget,
        changeOrigin: true
      },
      "/dashboard": {
        target: apiTarget,
        changeOrigin: true
      },
      "/service-requests": {
        target: apiTarget,
        changeOrigin: true
      },
      "/admin": {
        target: apiTarget,
        changeOrigin: true
      }
    }
  }
});
