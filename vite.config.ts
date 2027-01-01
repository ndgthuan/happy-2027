// d:\Studybase\projects\new-year-pixel\vite.config.ts
import { defineConfig } from "vite";

export default defineConfig({
  base: "./", // Đường dẫn tương đối để chạy được ở /happy-2027/ trên GitHub Pages
  server: {
    host: true, // Bind 0.0.0.0 + localhost so VS Code Ports tab detects automatically
    port: 5173,
    strictPort: true,
    allowedHosts: true // Allow VS Code Port Forwarding (*.devtunnels.ms) without host-block errors
  },
  preview: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: true
  }
});
