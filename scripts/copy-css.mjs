import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

mkdirSync("dist", { recursive: true });
copyFileSync("src/style.css", "dist/style.css");

// Bundlers drop "use client"; put it back at the top of every JS file so Next.js treats them as client code.
for (const file of readdirSync("dist")) {
  if (!file.endsWith(".js")) continue;
  const path = `dist/${file}`;
  const code = readFileSync(path, "utf8");
  if (!code.startsWith('"use client"')) writeFileSync(path, `"use client";\n${code}`);
}
