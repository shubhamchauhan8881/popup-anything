import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts", lightbox: "src/lightbox/index.ts" },
  format: ["esm"],
  dts: true,
  splitting: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
  target: "es2020",
  external: ["react", "react-dom"],
  onSuccess: "node scripts/copy-css.mjs",
});
