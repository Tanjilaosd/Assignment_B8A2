import { cp, mkdir } from "node:fs/promises";

// SQL is read at runtime, so it must ship alongside the compiled output.
await mkdir("dist/sql", { recursive: true });
await cp("sql", "dist/sql", { recursive: true });

console.log("Copied sql assets to dist/sql");
