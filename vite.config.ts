import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/synth": "http://localhost:8000",
      "/impl": "http://localhost:8000",
      "/reports": "http://localhost:8000",
      "/flash": "http://localhost:8000",
      "/tcl": "http://localhost:8000",
      "/simulation": "http://localhost:8000",
      "/bitstream": "http://localhost:8000",
      "/schematic": "http://localhost:8000",
      "/serial": "http://localhost:8000",
      "/api": "http://localhost:8000",
      "/ws": {
        target: "ws://localhost:8000",
        ws: true,
      },
    },
  },
});
