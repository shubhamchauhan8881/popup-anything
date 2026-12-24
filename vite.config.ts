import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Demo app: `npm run demo`. It imports the library straight from src.
export default defineConfig({
  root: "demo",
  plugins: [react()],
  build: { outDir: "../demo-dist", emptyOutDir: true },
});
